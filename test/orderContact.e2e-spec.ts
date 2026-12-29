import { randomInt } from 'node:crypto';
import { Account, TestApp } from './testApp';

type Shop = Awaited<ReturnType<TestApp['createRestaurant']>>;

/** Plenty, because the promotion tests change what an order costs in points. */
const POINTS = 1_000_000;
const HIDDEN = { customerName: null, customerPhone: null };

describe('the customer of an order, as a restaurant sees them', () => {
  let app: TestApp;
  let shop: Shop;
  let user: Account;
  let phone: string;
  let shown: object;

  beforeAll(async () => {
    app = await TestApp.start();
  });
  afterAll(() => app.stop());
  beforeEach(async () => {
    shop = await app.createRestaurant();
    // Two accounts cannot share a phone number
    phone = `+237${randomInt(1e8, 1e9)}`;
    shown = { customerName: 'Brice Talla', customerPhone: phone };
    user = await app.createAccount({
      firstName: 'Brice',
      surName: 'Talla',
      phone,
    });
  });

  const place = async (isDelivery = false) => {
    await app.setPoints(user, POINTS);
    const { body } = await app
      .call('post', '/orders', user, {
        branchId: shop.branchId,
        dishes: [{ id: shop.dishId, quantity: 1 }],
        isDelivery,
        deliveryAddress: isDelivery ? 'Rue Joffre' : undefined,
      })
      .expect(201);
    return (body as { id: string }).id;
  };

  /** The order in every answer that a restaurant can get. */
  const expectEverywhere = async (id: string, contact: object) => {
    const get = async (path: string) =>
      (await app.call('get', path, shop.owner).expect(200)).body as object;
    const lists = ['/branch-admin/orders', '/restaurant-admin/orders'];
    const seen = [await get(`/branch-admin/orders/${id}`)];
    for (const path of lists) {
      seen.push(await get(path));
    }
    expect(seen[0]).toMatchObject({ id, ...contact });
    for (const list of seen.slice(1)) {
      expect(list).toMatchObject({ data: [{ id, ...contact }] });
    }
    const text = JSON.stringify(seen);
    expect(text).not.toContain(user.email);
    if (contact === HIDDEN) {
      expect(text).not.toContain('Brice');
      expect(text).not.toContain(phone);
    }
  };
  const move = async (id: string, status: string, contact: object) => {
    const { body } = await app
      .call('patch', `/branch-admin/orders/${id}/status`, shop.owner, {
        status,
      })
      .expect(200);
    expect(body).toMatchObject({ status, ...contact });
    await expectEverywhere(id, contact);
  };

  it('shows the name and phone until the order is delivered', async () => {
    const id = await place(true);
    await expectEverywhere(id, shown);
    for (const status of [
      'confirmed',
      'preparing',
      'ready',
      'out_for_delivery',
    ]) {
      await move(id, status, shown);
    }
    await move(id, 'delivered', HIDDEN);
    await move(id, 'completed', HIDDEN);
  });

  it('hides them once the branch or the customer cancels', async () => {
    await move(await place(), 'cancelled', HIDDEN);

    shop = await app.createRestaurant();
    const id = await place();
    await app.call('patch', `/orders/${id}/cancel`, user).expect(200);
    await expectEverywhere(id, HIDDEN);
  });

  it('uses the username when there is no name', async () => {
    const userName = `u_${Date.now()}`;
    await app.prisma.user.update({
      where: { id: user.id },
      data: { userName, firstName: null, surName: null, phone: null },
    });
    await expectEverywhere(await place(), {
      customerName: userName,
      customerPhone: null,
    });
  });

  it('does not search orders by customer', async () => {
    await place();
    for (const path of ['/branch-admin/orders', '/restaurant-admin/orders']) {
      for (const query of ['search=Brice', 'customerPhone=600', 'userId=1']) {
        await app.call('get', `${path}?${query}`, shop.owner).expect(400);
      }
    }
  });
});
