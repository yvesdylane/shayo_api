import { Account, TestApp } from './testApp';

type Shop = Awaited<ReturnType<TestApp['createRestaurant']>>;

describe('restaurants, menus, staff and reviews', () => {
  let app: TestApp;
  let shop: Shop;

  beforeAll(async () => {
    app = await TestApp.start();
  });
  afterAll(() => app.stop());
  beforeEach(async () => {
    shop = await app.createRestaurant();
  });

  const menuDish = async () => {
    const { body } = await app
      .call('get', `/branches/${shop.branchId}/menu`)
      .expect(200);
    return (body as { dishes: { data: object[] } }).dishes.data[0];
  };

  it('shows verified restaurants only', async () => {
    const path = `/restaurants/${shop.restaurantId}`;
    await app.call('get', path).expect(200);
    const list = await app
      .call('get', '/restaurants?search=chez&limit=1')
      .expect(200);
    expect((list.body as { data: object[] }).data).toHaveLength(1);
    await app
      .call('patch', `/admin${path}`, shop.admin, { isVerified: false })
      .expect(200);
    await app.call('get', path).expect(404);
    await app.call('get', `${path}/branches`).expect(404);
    await app.call('get', `/branches/${shop.branchId}/menu`).expect(404);
  });

  it('validates paging and ids', async () => {
    await app.call('get', '/restaurants?limit=101').expect(400);
    await app.call('get', '/restaurants?page=0').expect(400);
    await app.call('get', '/restaurants?foo=1').expect(400);
    await app.call('get', '/restaurants/abc').expect(400);
    await app.call('get', '/restaurants/99999999999').expect(400);
  });

  it('lets a branch override and reset a price', async () => {
    const path = `/branch-admin/dishes/${shop.dishId}`;
    await app
      .call('post', '/branch-admin/dishes', shop.owner, {
        restaurantDishId: shop.restaurantDishId,
        price: 3000,
      })
      .expect(200);
    expect(await menuDish()).toMatchObject({
      price: 3000,
      isPriceOverridden: true,
    });
    await app.call('patch', path, shop.owner, { price: -1 }).expect(400);
    await app.call('delete', path, shop.owner).expect(204);
    expect(await menuDish()).toMatchObject({
      price: 2500,
      isPriceOverridden: false,
    });
  });

  it('gives a new branch the menu that exists already', async () => {
    const { body } = await app
      .call('post', '/restaurant-admin/branches', shop.owner, { name: 'Akwa' })
      .expect(201);
    const { id } = body as { id: number };
    const menu = await app.call('get', `/branches/${id}/menu`).expect(200);
    expect(menu.body).toMatchObject({
      dishes: { meta: { total: 1 } },
      drinks: { meta: { total: 1 } },
    });
    // The owner now has two branches and must choose
    await app.call('get', '/branch-admin/menu', shop.owner).expect(400);
    await app
      .call('get', '/branch-admin/menu', shop.owner)
      .set('X-Branch-Id', String(id))
      .expect(200);
    await app
      .call('delete', `/restaurant-admin/branches/${id}`, shop.owner)
      .expect(204);
  });

  it('keeps restaurants out of each other', async () => {
    const other = await app.createRestaurant();
    const calls = [
      ['patch', `/restaurant-admin/branches/${shop.branchId}`],
      ['delete', `/restaurant-admin/branches/${shop.branchId}`],
      ['patch', `/restaurant-admin/dishes/${shop.restaurantDishId}`],
      ['delete', `/restaurant-admin/dishes/${shop.restaurantDishId}`],
      ['patch', `/branch-admin/dishes/${shop.dishId}`],
      ['patch', `/branch-admin/drinks/${shop.drinkId}`],
    ] as const;
    for (const [method, path] of calls) {
      await app.call(method, path, other.owner, {}).expect(404);
    }
    await app
      .call('get', '/restaurant-admin/staff', other.owner)
      .set('X-Restaurant-Id', String(shop.restaurantId))
      .expect(403);
  });

  it('searches the dishes on the menu by name', async () => {
    const path = '/restaurant-admin/dishes';
    for (const name of ['Koki beans', 'Achu soup']) {
      await app
        .call('post', path, shop.owner, { name, price: 1500 })
        .expect(201);
    }
    const { body } = await app
      .call('get', `${path}?search=ACHU`, shop.owner)
      .expect(200);
    expect(body).toMatchObject({
      data: [{ name: 'Achu soup' }],
      meta: { total: 1 },
    });
    await app
      .call('get', `${path}?search=${'a'.repeat(101)}`, shop.owner)
      .expect(400);
  });

  it('searches the drinks on the menu by name', async () => {
    const path = '/restaurant-admin/drinks';
    for (const name of ['Ginger juice', 'Folere']) {
      await app
        .call('post', path, shop.owner, { name, price: 1500 })
        .expect(201);
    }
    const { body } = await app
      .call('get', `${path}?search=FOLERE`, shop.owner)
      .expect(200);
    expect(body).toMatchObject({
      data: [{ name: 'Folere' }],
      meta: { total: 1 },
    });
    await app
      .call('get', `${path}?search=${'a'.repeat(101)}`, shop.owner)
      .expect(400);
  });

  it('protects what has been ordered from deletion', async () => {
    const user = await app.createAccount();
    await app.setPoints(user, 10_000);
    await app
      .call('post', '/orders', user, {
        branchId: shop.branchId,
        dishes: [{ id: shop.dishId, quantity: 1 }],
      })
      .expect(201);
    const { owner, admin } = shop;
    await app
      .call(
        'delete',
        `/restaurant-admin/dishes/${shop.restaurantDishId}`,
        owner,
      )
      .expect(409);
    await app
      .call('delete', `/restaurant-admin/branches/${shop.branchId}`, owner)
      .expect(409);
    await app
      .call('delete', `/admin/restaurants/${shop.restaurantId}`, admin)
      .expect(409);
    await app
      .call(
        'delete',
        `/restaurant-admin/drinks/${shop.restaurantDrinkId}`,
        owner,
      )
      .expect(204);
  });

  it('manages staff and always keeps one admin', async () => {
    const { owner } = shop;
    const person = await app.createAccount();
    const add = (body: object) =>
      app.call('post', '/restaurant-admin/staff', owner, {
        email: person.email,
        ...body,
      });
    await add({ rank: 'BA' }).expect(400);
    await add({ rank: 'XX', branchId: shop.branchId }).expect(400);
    const { body } = await add({
      rank: 'BA',
      branchId: shop.branchId,
    }).expect(201);
    await add({ rank: 'ST', branchId: shop.branchId }).expect(409);
    await app.call('get', '/branch-admin/wallet', person).expect(200);
    await app.call('get', '/restaurant-admin/staff', person).expect(403);

    const path = `/restaurant-admin/staff/${(body as { id: number }).id}`;
    await app.call('patch', path, owner, { rank: 'ST' }).expect(200);
    await app.call('get', '/branch-admin/wallet', person).expect(403);

    const staff = await app
      .call('get', '/restaurant-admin/staff', owner)
      .expect(200);
    const self = (
      staff.body as { data: { id: number; userId: string }[] }
    ).data.find((member) => member.userId === owner.id)!;
    await app
      .call('delete', `/restaurant-admin/staff/${self.id}`, owner)
      .expect(409);
    await app.call('patch', path, owner, { rank: 'RA' }).expect(200);
    await app
      .call('delete', `/restaurant-admin/staff/${self.id}`, owner)
      .expect(204);
  });

  it('averages reviews and replaces a repeated one', async () => {
    const users: Account[] = [
      await app.createAccount(),
      await app.createAccount(),
    ];
    for (const user of users) await app.deliverOrder(user, shop);
    const review = (user: Account, score: number) =>
      app.call('post', '/reviews/dish', user, {
        dishId: shop.dishId,
        quality: score,
        quantity: score,
        presentation: score,
      });
    await Promise.all([review(users[0], 5), review(users[1], 2)]);
    expect(await menuDish()).toMatchObject({ rating: 3.5 });
    await review(users[1], 4).expect(201);
    expect(await menuDish()).toMatchObject({ rating: 4.5 });
    await review(users[0], 5.5).expect(400);

    const branch = { quality: 3, quantity: 3, presentation: 3 };
    await app
      .call('post', '/reviews/branch', users[0], {
        ...branch,
        branchId: shop.branchId,
      })
      .expect(201);
    await app
      .call('post', '/reviews/drink', users[0], {
        ...branch,
        drinkId: shop.drinkId,
      })
      .expect(201);
    const restaurant = await app
      .call('get', `/restaurants/${shop.restaurantId}`)
      .expect(200);
    expect(restaurant.body).toMatchObject({ rating: 3 });

    for (const type of ['dish', 'drink', 'branch']) {
      const mine = await app
        .call('get', `/reviews?type=${type}`, users[0])
        .expect(200);
      expect(mine.body).toMatchObject({ meta: { total: 1 } });
      const received = await app
        .call('get', `/branch-admin/reviews?type=${type}`, shop.owner)
        .expect(200);
      expect(received.body).toMatchObject({
        meta: { total: type === 'dish' ? 2 : 1 },
      });
    }
  });
});
