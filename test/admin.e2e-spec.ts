import { AdminRank } from '../src/types/ranks';
import { Account, TestApp } from './testApp';

describe('platform admins', () => {
  let app: TestApp;
  let admin: Account;

  beforeAll(async () => {
    app = await TestApp.start();
    admin = await app.createAdmin();
  });
  afterAll(() => app.stop());

  it('answers every list with a page', async () => {
    const paths = ['users', 'restaurants', 'admins', 'transactions'];
    for (const path of [...paths, 'payouts', 'promotions']) {
      const { body } = await app
        .call('get', `/admin/${path}?page=1&limit=5`, admin)
        .expect(200);
      expect(body).toMatchObject({ meta: { page: 1, limit: 5 } });
    }
  });

  it('shows the dashboard', async () => {
    const { body } = await app
      .call('get', '/admin/dashboard', admin)
      .expect(200);
    expect(body).toMatchObject({
      ordersByStatus: { pending: expect.any(Number) as number },
      totalSales: expect.any(Number) as number,
    });
  });

  it('finds, verifies and bans a user', async () => {
    const user = await app.createAccount({ isVerified: false });
    const path = `/admin/users/${user.id}`;
    const found = await app
      .call('get', `/admin/users?search=${user.email}`, admin)
      .expect(200);
    expect(found.body).toMatchObject({ meta: { total: 1 } });
    const updated = await app
      .call('patch', path, admin, { isVerified: true, isBanned: true })
      .expect(200);
    expect(updated.body).toMatchObject({
      isVerified: true,
      isBanned: true,
      verifiedAt: expect.any(String) as string,
    });
    expect(updated.body).not.toHaveProperty('password');
    await app.call('get', '/auth/me', user).expect(401);
    await app.call('get', path, admin).expect(200);
  });

  it('stops admins from acting above their rank or on themselves', async () => {
    const standard = await app.createAdmin(AdminRank.Standard);
    const ban = (actor: Account, target: Account) =>
      app.call('patch', `/admin/users/${target.id}`, actor, { isBanned: true });
    await ban(standard, admin).expect(403);
    await ban(admin, admin).expect(403);
    await ban(admin, standard).expect(200);
  });

  it('adds and removes admins, and never removes the last one', async () => {
    const user = await app.createAccount();
    const { body } = await app
      .call('post', '/admin/admins', admin, { userId: user.id, rank: 'SA' })
      .expect(201);
    await app
      .call('post', '/admin/admins', admin, { userId: user.id })
      .expect(409);
    const own = await app.prisma.admin.findUniqueOrThrow({
      where: { userId: admin.id },
    });
    await app.call('delete', `/admin/admins/${own.id}`, admin).expect(403);

    const results = await Promise.all([
      app.call('delete', `/admin/admins/${own.id}`, user),
      app.call('delete', `/admin/admins/${(body as { id: number }).id}`, admin),
    ]);
    expect(results.map((r) => r.status).sort()).toEqual([204, 403]);
    admin = results[0].status === 204 ? user : admin;
  });

  it('deletes a restaurant that never sold anything', async () => {
    const shop = await app.createRestaurant();
    const path = `/admin/restaurants/${shop.restaurantId}`;
    await app.call('get', path, admin).expect(200);
    await app.call('delete', path, admin).expect(204);
    await app.call('get', path, admin).expect(404);
  });
});
