import { Account, TestApp } from './testApp';

type Shop = Awaited<ReturnType<TestApp['createRestaurant']>>;

describe('review moderation', () => {
  let app: TestApp;
  let shop: Shop;
  let user: Account;

  beforeAll(async () => {
    app = await TestApp.start();
    shop = await app.createRestaurant();
    user = await app.createAccount();
  });
  afterAll(() => app.stop());

  const scores = (score: number) => ({
    quality: score,
    quantity: score,
    presentation: score,
  });

  it('lists every kind, and corrects the rating after a removal', async () => {
    const other = await app.createAccount();
    await app.deliverOrder(user, shop);
    await app.deliverOrder(other, shop);
    const review = (account: Account, type: string, body: object) =>
      app.call('post', `/reviews/${type}`, account, body).expect(201);
    const { dishId, drinkId, branchId, restaurantId } = shop;
    await review(user, 'dish', { dishId, ...scores(1), message: 'So salty' });
    await review(other, 'dish', { dishId, ...scores(5) });
    await review(user, 'drink', { drinkId, ...scores(4) });
    await review(user, 'branch', { branchId, ...scores(3) });

    const list = async (query: string) => {
      const { body } = await app
        .call(
          'get',
          `/admin/reviews?restaurantId=${restaurantId}&${query}`,
          shop.admin,
        )
        .expect(200);
      return body as { data: { id: string }[]; meta: { total: number } };
    };
    expect((await list('type=dish')).meta.total).toBe(2);
    expect((await list('type=branch')).meta.total).toBe(1);
    expect((await list('type=drink')).meta.total).toBe(1);
    expect((await list('type=dish&search=salty')).meta.total).toBe(1);
    const low = await list('type=dish&ratedBelow=3');
    expect(low).toMatchObject({
      meta: { total: 1 },
      data: [{ customer: { id: user.id }, branch: { id: branchId } }],
    });

    const path = `/admin/reviews/dish/${low.data[0].id}`;
    await app.call('delete', path, shop.admin).expect(204);
    await app.call('delete', path, shop.admin).expect(404);
    await app.call('delete', '/admin/reviews/soup/1', shop.admin).expect(400);
    const menu = await app.call('get', `/branches/${branchId}/menu`);
    expect(menu.body).toMatchObject({ dishes: { data: [{ rating: 5 }] } });
  });
});
