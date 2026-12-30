import { TestApp } from './testApp';

type Shop = Awaited<ReturnType<TestApp['createRestaurant']>>;

describe('dishes of every restaurant', () => {
  let app: TestApp;
  let shop: Shop;
  let name: string;

  beforeAll(async () => {
    app = await TestApp.start();
    shop = await app.createRestaurant();
    const { body } = await app.call('get', `/branches/${shop.branchId}/menu`);
    name = (body as { dishes: { data: { name: string }[] } }).dishes.data[0]
      .name;
  });
  afterAll(() => app.stop());

  const find = (query = '') =>
    app.call(
      'get',
      `/dishes?search=${encodeURIComponent(name.toUpperCase())}${query}`,
    );

  it('finds a dish by name with the place that sells it', async () => {
    const { body } = await find().expect(200);
    expect(body).toMatchObject({
      data: [
        {
          dish: { id: shop.dishId, name, price: 2500 },
          restaurant: { id: shop.restaurantId },
          branch: { id: shop.branchId },
        },
      ],
      meta: { total: 1 },
    });
  });

  it('filters by type and refuses an unknown one', async () => {
    const other = await find('&type=dessert').expect(200);
    expect(other.body).toMatchObject({ data: [], meta: { total: 0 } });
    await find('&type=main_course').expect(200);
    await find('&type=pizza').expect(400);
    await find('&limit=101').expect(400);
  });

  it('takes a search as text, never as SQL', async () => {
    const { body } = await app
      .call('get', `/dishes?search=${encodeURIComponent("' OR 1=1 --")}`)
      .expect(200);
    expect(body).toMatchObject({ data: [] });
  });

  it('shows a dish of several branches once, where it is available', async () => {
    const branch = await app
      .call('post', '/restaurant-admin/branches', shop.owner, { name: 'Akwa' })
      .expect(201);
    const { id } = branch.body as { id: number };
    expect((await find()).body).toMatchObject({ meta: { total: 1 } });
    await app.prisma.branchDish.update({
      where: { id: shop.dishId },
      data: { isAvailable: false },
    });
    expect((await find()).body).toMatchObject({ data: [{ branch: { id } }] });
  });

  it('hides restaurants that are not verified', async () => {
    await app
      .call('patch', `/admin/restaurants/${shop.restaurantId}`, shop.admin, {
        isVerified: false,
      })
      .expect(200);
    expect((await find()).body).toMatchObject({ meta: { total: 0 } });
  });
});
