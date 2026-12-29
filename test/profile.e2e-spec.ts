import { TestApp } from './testApp';

describe('what a restaurant admin may see and change', () => {
  let app: TestApp;

  beforeAll(async () => {
    app = await TestApp.start();
  });
  afterAll(() => app.stop());

  it('lists the roles of the account', async () => {
    const shop = await app.createRestaurant();
    const access = async (account = shop.owner) =>
      (await app.call('get', '/auth/me/access', account).expect(200)).body as {
        adminRank: string | null;
        restaurants: object[];
      };
    expect(await access()).toMatchObject({
      adminRank: null,
      restaurants: [{ restaurantId: shop.restaurantId, rank: 'RA' }],
    });
    expect(await access(shop.admin)).toEqual({
      adminRank: 'SA',
      restaurants: [],
    });
  });

  it('changes the profile, but not the verification', async () => {
    const { owner, restaurantId } = await app.createRestaurant();
    const path = '/restaurant-admin/restaurant';
    const { body } = await app
      .call('patch', path, owner, { name: 'Chez Mado', phone: '650000000' })
      .expect(200);
    expect(body).toMatchObject({ id: restaurantId, name: 'Chez Mado' });
    await app.call('patch', path, owner, { isVerified: false }).expect(400);
    await app.call('patch', path, owner, { name: null }).expect(400);
    const read = await app.call('get', path, owner).expect(200);
    expect(read.body).toMatchObject({ name: 'Chez Mado' });
  });
});
