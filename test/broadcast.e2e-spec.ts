import { TestApp } from './testApp';

type Shop = Awaited<ReturnType<TestApp['createRestaurant']>>;

describe('messages from the platform', () => {
  let app: TestApp;
  let shop: Shop;

  beforeAll(async () => {
    app = await TestApp.start();
    shop = await app.createRestaurant();
  });
  afterAll(() => app.stop());

  const send = (body: object) =>
    app.call('post', '/admin/notifications', shop.admin, {
      content: 'Closed on Monday',
      ...body,
    });

  it('reaches the chosen users or branches only', async () => {
    const [user, other] = [
      await app.createAccount(),
      await app.createAccount(),
    ];
    const one = await send({ audience: 'users', userIds: [user.id] });
    expect(one.body).toEqual({ recipients: 1 });
    const received = (userId: string) =>
      app.prisma.userNotification.count({
        where: { userId, content: 'Closed on Monday' },
      });
    expect([await received(user.id), await received(other.id)]).toEqual([1, 0]);

    for (const audience of [
      { audience: 'branches', branchIds: [shop.branchId] },
      { audience: 'restaurant', restaurantId: shop.restaurantId },
    ]) {
      const { body } = await send(audience).expect(201);
      expect(body).toEqual({ recipients: 1 });
    }
    const inbox = await app
      .call('get', '/branch-admin/notifications', shop.owner)
      .expect(200);
    expect(inbox.body).toMatchObject({ meta: { total: 2 } });
  });

  it('reaches everybody except banned accounts', async () => {
    const user = await app.createAccount();
    const banned = await app.createAccount({ isBanned: true });
    const content = 'Happy new year';
    await send({ audience: 'all_users', content }).expect(201);
    await send({ audience: 'all_branches', content }).expect(201);
    const received = (userId: string) =>
      app.prisma.userNotification.count({ where: { userId, content } });
    expect(await received(user.id)).toBe(1);
    expect(await received(banned.id)).toBe(0);
    expect(
      await app.prisma.branchNotification.count({
        where: { branchId: shop.branchId, content },
      }),
    ).toBe(1);
  });

  it('needs a complete audience that exists', async () => {
    await send({}).expect(400);
    await send({ audience: 'users' }).expect(400);
    await send({ audience: 'users', userIds: [] }).expect(400);
    await send({ audience: 'branches', branchIds: ['x'] }).expect(400);
    await send({ audience: 'all_users', content: '' }).expect(400);
    await send({ audience: 'branches', branchIds: [999999] }).expect(404);
    await send({ audience: 'restaurant', restaurantId: 999999 }).expect(404);
  });
});
