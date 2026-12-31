import { Account, TestApp } from './testApp';

type Shop = Awaited<ReturnType<TestApp['createRestaurant']>>;

const DAY = 86_400_000;
const period = (from = -DAY, to = DAY) => {
  const at = (offset: number) =>
    encodeURIComponent(new Date(Date.now() + offset).toISOString());
  return `from=${at(from)}&to=${at(to)}`;
};

/** Plenty, because the promotion tests change what an order costs in points. */
const POINTS = 1_000_000;

describe('reports', () => {
  let app: TestApp;
  let shop: Shop;
  let user: Account;

  beforeAll(async () => {
    app = await TestApp.start();
    shop = await app.createRestaurant();
    user = await app.createAccount();
    // Two dishes delivered, one order cancelled and one still open
    const delivered = await place({
      dishes: [{ id: shop.dishId, quantity: 2 }],
    });
    for (const status of ['preparing', 'ready', 'delivered']) {
      await move(delivered, status);
    }
    const drinks = [{ id: shop.drinkId, quantity: 1 }];
    await move(await place({ drinks }), 'cancelled');
    await place({ drinks });
  });
  afterAll(() => app.stop());

  const place = async (items: object) => {
    await app.setPoints(user, POINTS);
    const { body } = await app
      .call('post', '/orders', user, { branchId: shop.branchId, ...items })
      .expect(201);
    return (body as { id: string }).id;
  };
  const move = (id: string, status: string) =>
    app
      .call('patch', `/branch-admin/orders/${id}/status`, shop.owner, {
        status,
      })
      .expect(200);

  it('counts what was delivered', async () => {
    for (const path of [
      '/restaurant-admin/reports?',
      `/restaurant-admin/reports?branchId=${shop.branchId}&`,
      '/branch-admin/reports?',
    ]) {
      const { body } = await app
        .call('get', `${path}${period()}`, shop.owner)
        .expect(200);
      const report = body as { days: { sales: number }[] };
      expect(report).toMatchObject({
        sales: 5000,
        orders: 1,
        averageOrder: 5000,
        cancelledOrders: 1,
        branches: [{ branchId: shop.branchId, orders: 1, sales: 5000 }],
        bestSellers: [{ type: 'dish', quantity: 2, sales: 5000 }],
        leastSold: [
          { type: 'drink', quantity: 0, sales: 0 },
          { type: 'dish', quantity: 2 },
        ],
      });
      expect(report.days.map((day) => day.sales)).toEqual([0, 5000, 0]);
    }
  });

  it('is empty outside the period', async () => {
    const { body } = await app
      .call(
        'get',
        `/restaurant-admin/reports?${period(-9 * DAY, -8 * DAY)}`,
        shop.owner,
      )
      .expect(200);
    expect(body).toMatchObject({ sales: 0, averageOrder: 0, bestSellers: [] });
  });

  it('adds the whole platform for admins', async () => {
    const { body } = await app
      .call('get', `/admin/reports?${period()}`, shop.admin)
      .expect(200);
    const report = body as Record<string, number> & { restaurants: object[] };
    expect(report.sales).toBeGreaterThanOrEqual(5000);
    expect(report.newCustomers).toBeGreaterThanOrEqual(3);
    expect(report.restaurants.length).toBeGreaterThanOrEqual(1);
    for (const key of ['topUps', 'payouts', 'promotionPoints', 'freePoints']) {
      expect(report[key]).toEqual(expect.any(Number));
    }
  });

  it('shows which restaurants the promotions paid for', async () => {
    const promoted = await app.createRestaurant();
    const user = await app.createAccount();
    for (const deduction of [1_000_000, 0]) {
      const { id } = await app.deliverOrder(user, promoted);
      await app.prisma.payment.create({
        data: { orderId: id, userId: user.id, points: 1, deduction },
      });
    }
    const fullPrice = await app.createRestaurant();
    await app.deliverOrder(user, fullPrice);
    const { body } = await app
      .call('get', `/admin/reports?${period()}`, promoted.admin)
      .expect(200);
    const { promotionRestaurants } = body as { promotionRestaurants: object[] };
    expect(promotionRestaurants).toContainEqual({
      restaurantId: promoted.restaurantId,
      restaurantName: 'Chez Shayo',
      orders: 2,
      discountedOrders: 1,
      points: 1_000_000,
    });
    expect(promotionRestaurants).not.toContainEqual(
      expect.objectContaining({ restaurantId: fullPrice.restaurantId }),
    );
  });

  it('refuses a bad period and the branch of another restaurant', async () => {
    const get = (query: string) =>
      app.call('get', `/restaurant-admin/reports?${query}`, shop.owner);
    await get('').expect(400);
    await get(period(DAY, -DAY)).expect(400);
    await get(period(-400 * DAY)).expect(400);
    const other = await app.createRestaurant();
    await get(`${period()}&branchId=${other.branchId}`).expect(404);
  });
});
