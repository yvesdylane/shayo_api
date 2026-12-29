import { Account, TestApp } from './testApp';

type Shop = Awaited<ReturnType<TestApp['createRestaurant']>>;

/** Plenty, because the promotion tests change what an order costs in points. */
const POINTS = 1_000_000;

describe('orders seen by platform admins', () => {
  let app: TestApp;
  let shop: Shop;
  let user: Account;

  beforeAll(async () => {
    app = await TestApp.start();
  });
  afterAll(() => app.stop());
  beforeEach(async () => {
    shop = await app.createRestaurant();
    user = await app.createAccount();
  });

  const place = async (account = user) => {
    await app.setPoints(account, POINTS);
    const { body } = await app
      .call('post', '/orders', account, {
        branchId: shop.branchId,
        dishes: [{ id: shop.dishId, quantity: 1 }],
      })
      .expect(201);
    return (body as { id: string }).id;
  };
  const cancel = (id: string, body: object = { reason: 'Kitchen on fire' }) =>
    app.call('post', `/admin/orders/${id}/cancel`, shop.admin, body);

  it('finds orders by place, customer, stage and number', async () => {
    const id = await place();
    const queries = [
      `restaurantId=${shop.restaurantId}`,
      `branchId=${shop.branchId}&stage=open`,
      `userId=${user.id}&status=pending`,
      `search=${user.email.split('@')[0]}`,
      `search=${id}&userId=${user.id}`,
    ];
    for (const query of queries) {
      const { body } = await app
        .call('get', `/admin/orders?${query}`, shop.admin)
        .expect(200);
      expect(body).toMatchObject({
        meta: { total: 1 },
        data: [
          {
            id,
            customer: { id: user.id },
            branch: { id: shop.branchId, restaurantName: 'Chez Shayo' },
          },
        ],
      });
    }
    const none = await app
      .call('get', `/admin/orders?userId=${user.id}&stage=finished`, shop.admin)
      .expect(200);
    expect(none.body).toMatchObject({ meta: { total: 0 } });

    const order = await app
      .call('get', `/admin/orders/${id}`, shop.admin)
      .expect(200);
    expect(order.body).toMatchObject({ id, totalPrice: 2500 });
  });

  it('refunds a cancelled order once and tells everybody why', async () => {
    const id = await place();
    await cancel(id, {}).expect(400);
    const results = await Promise.all([cancel(id), cancel(id)]);
    const statuses = results.map((r) => r.status).sort((a, b) => a - b);
    expect(statuses[0]).toBeLessThan(300);
    expect(statuses[1]).toBe(409);

    const wallet = await app.call('get', '/wallet', user).expect(200);
    expect(wallet.body).toMatchObject({ currentPoint: POINTS });
    expect(await app.branchWallet(shop.branchId)).toMatchObject({ pending: 0 });
    const content = expect.stringContaining('Kitchen on fire') as string;
    expect(
      await app.prisma.userNotification.findFirst({
        where: { userId: user.id },
        orderBy: { id: 'desc' },
      }),
    ).toMatchObject({ content });
    expect(
      await app.prisma.branchNotification.findFirst({
        where: { branchId: shop.branchId },
        orderBy: { id: 'desc' },
      }),
    ).toMatchObject({ content });
  });

  it('refuses delivered orders and orders of the admin', async () => {
    const own = await place(shop.admin);
    await cancel(own).expect(403);

    const id = await place();
    for (const status of ['preparing', 'ready', 'delivered']) {
      await app
        .call('patch', `/branch-admin/orders/${id}/status`, shop.owner, {
          status,
        })
        .expect(200);
    }
    await cancel(id).expect(409);
    await cancel('999999').expect(404);
  });
});
