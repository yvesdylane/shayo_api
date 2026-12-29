import { randomBytes } from 'node:crypto';
import { TestApp } from './testApp';

describe('money seen by platform admins', () => {
  let app: TestApp;

  beforeAll(async () => {
    app = await TestApp.start();
  });
  afterAll(() => app.stop());

  it('lists the free points with the customer', async () => {
    const admin = await app.createAdmin();
    const user = await app.createAccount();
    await app
      .call('post', `/admin/users/${user.id}/grant-points`, admin, {
        points: 300,
        expiresAt: new Date(Date.now() + 86_400_000).toISOString(),
        source: 'Birthday',
      })
      .expect(201);
    const name = user.email.split('@')[0];
    for (const query of [`userId=${user.id}`, `search=${name}`]) {
      const { body } = await app
        .call('get', `/admin/point-grants?${query}`, admin)
        .expect(200);
      expect(body).toMatchObject({
        meta: { total: 1 },
        data: [{ amount: 300, customer: { id: user.id } }],
      });
    }
  });

  it('totals the wallets of a restaurant and its pending payouts', async () => {
    const shop = await app.createRestaurant();
    const branch = `Akwa ${randomBytes(4).toString('hex')}`;
    await app
      .call('post', '/restaurant-admin/branches', shop.owner, { name: branch })
      .expect(201);
    await app.prisma.branchWallet.updateMany({
      where: { branch: { restaurantId: shop.restaurantId } },
      data: { currentBalance: 1000 },
    });
    await app
      .call('post', '/branch-admin/payout-request', shop.owner, {
        provider: 'mtn_momo',
        amount: 400,
        phone: '650000000',
      })
      .set('X-Branch-Id', String(shop.branchId))
      .expect(201);

    const { body } = await app
      .call(
        'get',
        `/admin/wallets?restaurantId=${shop.restaurantId}&limit=1`,
        shop.admin,
      )
      .expect(200);
    expect(body).toMatchObject({
      currentBalance: 1600,
      pendingPayouts: 400,
      wallets: {
        meta: { total: 2 },
        data: [{ currentBalance: 1000, branch: { name: branch } }],
      },
    });
    const found = await app
      .call(
        'get',
        `/admin/wallets?search=${encodeURIComponent(branch)}`,
        shop.admin,
      )
      .expect(200);
    expect(found.body).toMatchObject({ wallets: { meta: { total: 1 } } });
  });

  it('shows the system settings', async () => {
    const admin = await app.createAdmin();
    const { body } = await app
      .call('get', '/admin/system-settings', admin)
      .expect(200);
    expect(body).toMatchObject({
      conversionRate: expect.any(Number) as number,
    });
  });
});
