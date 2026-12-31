import { Account, TestApp } from './testApp';

type Shop = Awaited<ReturnType<TestApp['createRestaurant']>>;
interface Order {
  id: string;
  status: string;
  totalPrice: number;
  payment: { points: number; deduction: number };
}

describe('wallet and orders', () => {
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

  /** 2 dishes and 1 drink: 5500 FCFA. */
  const basket = () => ({
    branchId: shop.branchId,
    dishes: [{ id: shop.dishId, quantity: 2 }],
    drinks: [{ id: shop.drinkId, quantity: 1 }],
  });
  const place = (body: object = basket()) =>
    app.call('post', '/orders', user, body);
  const points = async () => {
    const { body } = await app.call('get', '/wallet', user).expect(200);
    const wallet = body as { currentPoint: number; specialPoint: number };
    return [wallet.currentPoint, wallet.specialPoint];
  };
  const move = (id: string, status: string) =>
    app.call('patch', `/branch-admin/orders/${id}/status`, shop.owner, {
      status,
    });

  it('tops up only after an admin has checked it, and only once', async () => {
    const topUp = {
      provider: 'mtn_momo',
      amount: 5000,
      phone: '+237650000000',
      trxId: `MP${Date.now()}`,
    };
    const { body } = await app
      .call('post', '/wallet/top-up', user, topUp)
      .expect(201);
    const { id } = body as { id: string };
    await app.call('post', '/wallet/top-up', user, topUp).expect(409);
    expect(await points()).toEqual([0, 0]);

    const verify = () =>
      app.call('patch', `/admin/transactions/${id}/verify`, shop.admin, {});
    const results = await Promise.all([verify(), verify(), verify()]);
    expect(results.map((r) => r.status).sort()).toEqual([200, 409, 409]);
    expect(await points()).toEqual([5000, 0]);

    const list = await app
      .call('get', '/wallet/transactions?status=verified', user)
      .expect(200);
    expect(list.body).toMatchObject({ meta: { total: 1 } });
  });

  it('rejects a top-up with a reason, and refuses a self review', async () => {
    const send = (account: Account) =>
      app.call('post', '/wallet/top-up', account, {
        provider: 'orange_money',
        amount: 100,
        phone: '650000000',
        trxId: `R-${account.id}`,
      });
    const { id } = (await send(user)).body as { id: string };
    const own = (await send(shop.admin)).body as { id: string };
    const review = (transaction: string, body: object) =>
      app.call(
        'patch',
        `/admin/transactions/${transaction}/verify`,
        shop.admin,
        body,
      );
    await review(own.id, {}).expect(403);
    await review(id, { approve: false }).expect(400);
    const rejected = await review(id, { approve: false, reason: 'Not found' });
    expect(rejected.body).toMatchObject({ status: 'rejected' });
    expect(await points()).toEqual([0, 0]);
  });

  it('lists open and past orders apart, with their restaurant', async () => {
    await app.setPoints(user, 11000);
    const first = (await place().expect(201)).body as Order;
    const second = (await place().expect(201)).body as Order;
    await app.call('patch', `/orders/${first.id}/cancel`, user).expect(200);

    const list = async (query: string) =>
      (await app.call('get', `/orders?${query}`, user).expect(200)).body as {
        data: Order[];
        meta: { total: number };
      };
    const open = await list('isOpen=true');
    expect(open.data.map((order) => order.id)).toEqual([second.id]);
    expect(open.data[0]).toMatchObject({
      restaurantId: shop.restaurantId,
      restaurantName: 'Chez Shayo',
      branchName: 'Bastos',
    });
    const past = await list('isOpen=false');
    expect(past.data.map((order) => order.id)).toEqual([first.id]);
    expect((await list('')).meta.total).toBe(2);
    expect((await list('isOpen=true&status=cancelled')).meta.total).toBe(0);
    await app.call('get', '/orders?isOpen=maybe', user).expect(400);
  });

  it('pays with prices from the database and settles on delivery', async () => {
    await app.setPoints(user, 6000);
    const { body } = await place().expect(201);
    const order = body as Order;
    expect(order).toMatchObject({
      status: 'pending',
      totalPrice: 5500,
      payment: { points: 5500, deduction: 0 },
    });
    expect(await points()).toEqual([500, 0]);
    expect(await app.branchWallet(shop.branchId)).toMatchObject({
      pending: 5500,
      current: 0,
    });

    await move(order.id, 'delivered').expect(409);
    await move(order.id, 'preparing').expect(200);
    await app.call('patch', `/orders/${order.id}/cancel`, user).expect(409);
    await move(order.id, 'ready').expect(200);
    await move(order.id, 'out_for_delivery').expect(409);
    const delivered = await Promise.all([
      move(order.id, 'delivered'),
      move(order.id, 'delivered'),
    ]);
    expect(delivered.map((r) => r.status).sort()).toEqual([200, 409]);
    expect(await app.branchWallet(shop.branchId)).toEqual({
      pending: 0,
      current: 5500,
      earned: 5500,
      spent: 0,
    });
    const news = await app.call('get', '/notifications', user).expect(200);
    expect(news.body).toMatchObject({ meta: { total: 3 } });
  });

  it('refuses an empty, unknown, unavailable or unaffordable order', async () => {
    await place({ branchId: shop.branchId }).expect(400);
    await place({ ...basket(), dishes: [{ id: 1, quantity: 0 }] }).expect(400);
    await place({
      ...basket(),
      dishes: [{ id: shop.dishId, quantity: 1, price: 1 }],
    }).expect(400);
    await place({
      ...basket(),
      dishes: [{ id: 999_999, quantity: 1 }],
    }).expect(400);
    await place({ ...basket(), isDelivery: true }).expect(400);
    await place().expect(402);
    await app
      .call('patch', `/branch-admin/dishes/${shop.dishId}`, shop.owner, {
        isAvailable: false,
      })
      .expect(200);
    await place().expect(409);
    expect(await app.branchWallet(shop.branchId)).toMatchObject({ pending: 0 });
  });

  it('never spends the same points twice', async () => {
    await app.setPoints(user, 6000);
    const results = await Promise.all([place(), place(), place(), place()]);
    expect(results.map((r) => r.status).sort()).toEqual([201, 402, 402, 402]);
    expect(await points()).toEqual([500, 0]);
  });

  it('places a repeated request once', async () => {
    await app.setPoints(user, 20_000);
    const send = () => place().set('Idempotency-Key', 'same-key-1234');
    const results = await Promise.all([send(), send(), send()]);
    results.push(await send());
    expect(results.map((r) => r.status)).toEqual([201, 201, 201, 201]);
    expect(new Set(results.map((r) => (r.body as Order).id)).size).toBe(1);
    expect(await points()).toEqual([14_500, 0]);
    await place().set('Idempotency-Key', 'bad key').expect(400);
  });

  it('gives expiring points back as expiring points', async () => {
    await app.setPoints(user, 5000);
    await app
      .call('post', `/admin/users/${user.id}/grant-points`, shop.admin, {
        points: 1000,
        expiresAt: new Date(Date.now() + 86_400_000).toISOString(),
      })
      .expect(201);
    expect(await points()).toEqual([5000, 1000]);

    const { id } = (await place().expect(201)).body as Order;
    expect(await points()).toEqual([500, 0]);
    const cancel = () => app.call('patch', `/orders/${id}/cancel`, user);
    const results = await Promise.all([cancel(), cancel()]);
    expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
    expect(await points()).toEqual([5000, 1000]);
    expect(await app.branchWallet(shop.branchId)).toMatchObject({ pending: 0 });
  });

  it('refunds when the branch cancels', async () => {
    await app.setPoints(user, 5500);
    const { id } = (await place().expect(201)).body as Order;
    await move(id, 'cancelled').expect(200);
    expect(await points()).toEqual([5500, 0]);
  });

  it('hides orders from other users and other branches', async () => {
    await app.setPoints(user, 5500);
    const { id } = (await place().expect(201)).body as Order;
    const stranger = await app.createAccount();
    const other = await app.createRestaurant();
    await app.call('get', `/orders/${id}`, user).expect(200);
    await app.call('get', `/orders/${id}`, stranger).expect(404);
    await app.call('patch', `/orders/${id}/cancel`, stranger).expect(404);
    await app
      .call('get', `/branch-admin/orders/${id}`, other.owner)
      .expect(404);
    await app
      .call('patch', `/branch-admin/orders/${id}/status`, other.owner, {
        status: 'preparing',
      })
      .expect(404);
    await app
      .call('get', '/branch-admin/orders', other.owner)
      .set('X-Branch-Id', String(shop.branchId))
      .expect(403);
  });

  it('pays out a balance once, and gives a rejected payout back', async () => {
    await app.prisma.branchWallet.update({
      where: { branchId: shop.branchId },
      data: { currentBalance: 1000 },
    });
    const request = (amount: number) =>
      app.call('post', '/branch-admin/payout-request', shop.owner, {
        provider: 'mtn_momo',
        amount,
        phone: '650000000',
      });
    const results = await Promise.all([request(700), request(700)]);
    expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
    const first = results.find((r) => r.status === 201)!.body as { id: string };
    const second = (await request(300).expect(201)).body as { id: string };
    expect(await app.branchWallet(shop.branchId)).toMatchObject({ current: 0 });

    const process = (id: string, body: object) =>
      app.call('post', `/admin/payouts/${id}/process`, shop.admin, body);
    await process(first.id, {}).expect(400);
    await process(first.id, { trxId: `OUT-${first.id}` }).expect(200);
    await process(first.id, { trxId: `OUT-${first.id}-2` }).expect(409);
    await process(second.id, { approve: false, reason: 'Wrong number' }).expect(
      200,
    );
    expect(await app.branchWallet(shop.branchId)).toMatchObject({
      current: 300,
      spent: 700,
    });
    const history = await app
      .call('get', '/branch-admin/payout-requests', shop.owner)
      .expect(200);
    expect(history.body).toMatchObject({ meta: { total: 2 } });
  });
});

/**
 * Promotions and settings change the price of every order, so they are tested
 * in this file, after the tests above and never next to them.
 */
describe('promotions and settings', () => {
  let app: TestApp;
  let admin: Account;

  beforeAll(async () => {
    app = await TestApp.start();
    admin = await app.createAdmin();
  });
  afterAll(() => app.stop());

  const create = (body: object) =>
    app.call('post', '/admin/promotions', admin, {
      name: 'Promo',
      startDate: '2026-01-01',
      ...body,
    });

  it('creates the settings once when many requests come first', async () => {
    const read = () => app.call('get', '/admin/system-settings', admin);
    const change = () => app.call('patch', '/admin/system-settings', admin, {});
    for (let round = 0; round < 5; round++) {
      await app.prisma.systemSetting.deleteMany();
      const answers = await Promise.all(
        Array.from({ length: 10 }, (_, i) => (i % 2 ? change() : read())),
      );
      expect(answers.map((answer) => answer.status)).toEqual(
        Array(10).fill(200),
      );
      expect(await app.prisma.systemSetting.count()).toBe(1);
    }
  });

  it('checks the config against the type', async () => {
    await create({ type: 'top_up_bonus', config: {} }).expect(400);
    await create({
      type: 'top_up_bonus',
      config: { percent: 101, maxPoints: 1 },
    }).expect(400);
    // A percentage without a maximum could cost any amount
    for (const type of ['top_up_bonus', 'order_deduction']) {
      await create({ type, config: { percent: 5 } }).expect(400);
    }
    await create({ type: 'order_deduction', config: { hack: 1 } }).expect(400);
    await create({
      type: 'special_point_grant',
      config: { points: 5 },
    }).expect(400);
    await create({
      type: 'top_up_bonus',
      config: { percent: 5, maxPoints: 100 },
      endDate: '2025-01-01',
    }).expect(400);
  });

  it('updates and deletes a promotion', async () => {
    const { body } = await create({
      type: 'special_point_grant',
      config: { points: 50, expiresInDays: 7 },
    }).expect(201);
    const { id } = body as { id: number };
    const path = `/admin/promotions/${id}`;
    const user = await app.createAccount();
    const other = await app.createAccount();
    const grant = (userIds: string[]) =>
      app.call('post', '/admin/users/grant-points-bulk', admin, {
        userIds,
        promotionId: id,
      });
    await grant([user.id, other.id]).expect(201);
    await grant([user.id, '00000000-0000-4000-8000-000000000000']).expect(404);
    const wallet = await app.call('get', '/wallet', user).expect(200);
    expect(wallet.body).toMatchObject({ specialPoint: 50, lifetimePoint: 50 });

    await app.call('patch', path, admin, { isActive: false }).expect(200);
    await grant([user.id]).expect(400);
    await app
      .call('patch', path, admin, { config: { points: -1 } })
      .expect(400);
    await app.call('delete', path, admin).expect(204);
    await app.call('delete', path, admin).expect(404);
  });

  it('applies the rate, the bonus and the deduction', async () => {
    await app
      .call('patch', '/admin/system-settings', admin, { conversionRate: 10 })
      .expect(200);
    await create({
      type: 'top_up_bonus',
      config: { percent: 10, maxPoints: 500, expiresInDays: 7 },
    }).expect(201);
    await create({
      type: 'order_deduction',
      config: { percent: 20, maxPoints: 40 },
    }).expect(201);

    const shop = await app.createRestaurant();
    const user = await app.createAccount();
    const topUp = await app
      .call('post', '/wallet/top-up', user, {
        provider: 'mtn_momo',
        amount: 5005,
        phone: '650000000',
        trxId: 'PROMO-1',
      })
      .expect(201);
    const { id } = topUp.body as { id: string };
    await app
      .call('patch', `/admin/transactions/${id}/verify`, admin, {})
      .expect(200);
    const wallet = await app.call('get', '/wallet', user).expect(200);
    expect(wallet.body).toMatchObject({ currentPoint: 500, specialPoint: 50 });

    // 2500 FCFA is 250 points, less 40
    const order = await app
      .call('post', '/orders', user, {
        branchId: shop.branchId,
        dishes: [{ id: shop.dishId, quantity: 1 }],
      })
      .expect(201);
    expect(order.body).toMatchObject({
      totalPrice: 2500,
      payment: { points: 210, deduction: 40, reason: 'Promo' },
    });
    expect(await app.branchWallet(shop.branchId)).toMatchObject({
      pending: 2500,
    });
  });
});
