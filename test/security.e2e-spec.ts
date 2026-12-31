import { AdminRank } from '../src/types/ranks';
import { Account, TestApp } from './testApp';

const DAY = 24 * 60 * 60 * 1000;

describe('Security (e2e)', () => {
  let t: TestApp;
  let shop: Awaited<ReturnType<TestApp['createRestaurant']>>;

  beforeAll(async () => {
    t = await TestApp.start();
    shop = await t.createRestaurant();
  });

  afterAll(() => t.stop());

  const order = (account: Account) =>
    t.call('post', '/orders', account, {
      branchId: shop.branchId,
      dishes: [{ id: shop.dishId, quantity: 1 }],
    });

  describe('order promotions', () => {
    let id: number;

    beforeAll(async () => {
      const { body } = await t
        .call('post', '/admin/promotions', shop.admin, {
          name: 'Half price',
          type: 'order_deduction',
          config: { percent: 50, maxPoints: 100 },
          startDate: new Date(Date.now() - DAY),
        })
        .expect(201);
      id = (body as { id: number }).id;
    });

    afterAll(() =>
      t.call('delete', `/admin/promotions/${id}`, shop.admin).expect(204),
    );

    const deductionFor = async (account: Account) => {
      await t.setPoints(account, 1_000_000);
      const { body } = await order(account).expect(201);
      return (body as { payment: { deduction: number } }).payment.deduction;
    };

    it('lowers the price for a customer', async () => {
      expect(await deductionFor(await t.createAccount())).toBeGreaterThan(0);
    });

    it('gives nothing to the restaurant that is paid the full price', async () => {
      expect(await deductionFor(shop.owner)).toBe(0);
    });
  });

  it('takes a review only from someone who received the order', async () => {
    const user = await t.createAccount();
    const { branchId, dishId, drinkId } = shop;
    const scores = { quality: 5, quantity: 5, presentation: 5 };
    const review = (type: string, id: object) =>
      t.call('post', `/reviews/${type}`, user, { ...id, ...scores });

    await review('dish', { dishId }).expect(403);
    await review('drink', { drinkId }).expect(403);
    await review('branch', { branchId }).expect(403);

    await t.deliverOrder(user, { branchId, dishId }, 'preparing');
    await t.deliverOrder(user, { branchId, dishId }, 'cancelled');
    await t.deliverOrder(await t.createAccount(), { branchId, dishId });
    await review('dish', { dishId }).expect(403);
    await review('branch', { branchId }).expect(403);

    await t.deliverOrder(user, { branchId, dishId });
    await review('dish', { dishId }).expect(201);
    await review('branch', { branchId }).expect(201);
    await review('drink', { drinkId }).expect(403);
  });

  it('does not let an admin give points to themselves', async () => {
    const admin = await t.createAdmin(AdminRank.Standard);
    const other = await t.createAccount();
    const grant = {
      points: 1000,
      expiresAt: new Date(Date.now() + DAY),
    };
    await t
      .call('post', `/admin/users/${admin.id}/grant-points`, admin, grant)
      .expect(403);
    await t
      .call('post', '/admin/users/grant-points-bulk', admin, {
        ...grant,
        userIds: [other.id, admin.id],
      })
      .expect(403);
    await t
      .call('post', `/admin/users/${other.id}/grant-points`, admin, grant)
      .expect(201);
  });

  it('refuses the same operator transaction written in another case', async () => {
    const user = await t.createAccount();
    const topUp = (trxId: string) =>
      t.call('post', '/wallet/top-up', user, {
        provider: 'mtn_momo',
        amount: 5000,
        phone: '670000000',
        trxId,
      });
    await topUp('MP261231.0901.A12345').expect(201);
    await topUp('mp261231.0901.a12345').expect(409);
  });

  describe('accounts whose email is not verified', () => {
    let stranger: Account;

    beforeAll(async () => {
      stranger = await t.createAccount({ isVerified: false });
    });

    it('cannot become staff', () =>
      t
        .call('post', '/restaurant-admin/staff', shop.owner, {
          email: stranger.email,
          rank: 'BA',
          branchId: shop.branchId,
        })
        .expect(409));

    it('cannot become the owner of a restaurant', () =>
      t
        .call('patch', `/admin/restaurants/${shop.restaurantId}`, shop.admin, {
          ownerId: stranger.id,
        })
        .expect(409));

    it('cannot become an admin', () =>
      t
        .call('post', '/admin/admins', shop.admin, { userId: stranger.id })
        .expect(409));
  });

  it('cleans hostile text without freezing the server', async () => {
    const start = Date.now();
    await t
      .call('post', '/auth/login', undefined, {
        email: '<'.repeat(90_000),
        password: 'x',
      })
      .expect(400);
    expect(Date.now() - start).toBeLessThan(500);
  });

  it('answers a deeply nested body with a client error', () =>
    t
      .call('post', '/auth/login')
      .set('Content-Type', 'application/json')
      .send(`{"email":${'['.repeat(45_000)}${']'.repeat(45_000)}}`)
      .expect(400));

  it('spends points once when orders arrive together', async () => {
    const user = await t.createAccount();
    const { body } = await t.call('get', '/wallet', user).expect(200);
    const rate = (body as { topUp: { conversionRate: number } }).topUp
      .conversionRate;
    await t.setPoints(user, Math.ceil(2500 / rate));
    const answers = await Promise.all(
      Array.from({ length: 8 }, () => order(user)),
    );
    expect(answers.filter(({ status }) => status === 201)).toHaveLength(1);
  });

  it('hides the orders and branches of others', async () => {
    const [user, thief] = [await t.createAccount(), await t.createAccount()];
    await t.setPoints(user, 1_000_000);
    const { body } = await order(user).expect(201);
    const path = `/orders/${(body as { id: string }).id}`;
    await t.call('get', path, thief).expect(404);
    await t.call('patch', `${path}/cancel`, thief).expect(404);

    const other = await t.createRestaurant();
    await t.call('get', `/branch-admin${path}`, other.owner).expect(404);
    await t
      .call('get', '/branch-admin/orders', other.owner)
      .set('X-Branch-Id', String(shop.branchId))
      .expect(403);
    await t
      .call('get', '/restaurant-admin/staff', other.owner)
      .set('X-Restaurant-Id', String(shop.restaurantId))
      .expect(403);
  });
});
