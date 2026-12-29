import { randomBytes } from 'node:crypto';
import { TestApp } from './testApp';

type Shop = Awaited<ReturnType<TestApp['createRestaurant']>>;
interface Item {
  id: number;
  name: string;
}

describe('shared catalogue', () => {
  let app: TestApp;
  let shop: Shop;

  beforeAll(async () => {
    app = await TestApp.start();
    shop = await app.createRestaurant();
  });
  afterAll(() => app.stop());

  it.each([
    ['dishes', 'main_course', 'dessert'],
    ['drinks', 'juice', 'beer'],
  ])('manages %s', async (path, type, otherType) => {
    const url = `/admin/${path}`;
    const name = `Item ${randomBytes(6).toString('hex')}`;
    const { body } = await app
      .call('post', url, shop.admin, { name, type, origin: 'Littoral' })
      .expect(201);
    const item = body as Item;
    expect(item).toMatchObject({ name, type, restaurants: 0 });
    await app
      .call('post', url, shop.admin, { name: name.toUpperCase() })
      .expect(409);
    await app.call('post', url, shop.admin, { type }).expect(400);

    const renamed = await app
      .call('patch', `${url}/${item.id}`, shop.admin, { name: `${name} bis` })
      .expect(200);
    expect(renamed.body).toMatchObject({ name: `${name} bis`, type });
    const search = encodeURIComponent(name);
    for (const [filter, total] of [
      [type, 1],
      [otherType, 0],
    ]) {
      const found = await app
        .call('get', `${url}?search=${search}&type=${filter}`, shop.admin)
        .expect(200);
      expect(found.body).toMatchObject({ meta: { total } });
    }

    await app.call('delete', `${url}/${item.id}`, shop.admin).expect(204);
    await app.call('delete', `${url}/${item.id}`, shop.admin).expect(404);
  });

  it('keeps a dish that is on a menu', async () => {
    const { dishId } = await app.prisma.restaurantDish.findUniqueOrThrow({
      where: { id: shop.restaurantDishId },
    });
    await app.call('delete', `/admin/dishes/${dishId}`, shop.admin).expect(409);
  });
});
