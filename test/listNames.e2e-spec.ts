import { TestApp } from './testApp';

type Shop = Awaited<ReturnType<TestApp['createRestaurant']>>;

describe('names in the lists of the dashboard', () => {
  let app: TestApp;
  let shop: Shop;

  beforeAll(async () => {
    app = await TestApp.start();
    shop = await app.createRestaurant();
  });
  afterAll(() => app.stop());

  it('finds a top-up by its customer or its transaction id', async () => {
    const user = await app.createAccount({ firstName: 'Clarisse' });
    const trxId = `OM-${user.id}`.toUpperCase();
    await app
      .call('post', '/wallet/top-up', user, {
        provider: 'orange_money',
        amount: 5000,
        phone: '650000000',
        trxId,
      })
      .expect(201);
    const name = user.email.split('@')[0];
    for (const search of [trxId.toLowerCase(), name]) {
      const { body } = await app
        .call('get', `/admin/transactions?search=${search}`, shop.admin)
        .expect(200);
      expect(body).toMatchObject({
        meta: { total: 1 },
        data: [
          {
            trxId,
            branch: null,
            customer: { id: user.id, firstName: 'Clarisse' },
          },
        ],
      });
    }
  });

  it('names the branch of a payout', async () => {
    await app.prisma.branchWallet.update({
      where: { branchId: shop.branchId },
      data: { currentBalance: 1000 },
    });
    await app
      .call('post', '/branch-admin/payout-request', shop.owner, {
        provider: 'mtn_momo',
        amount: 400,
        phone: '650000000',
      })
      .expect(201);
    const { body } = await app
      .call(
        'get',
        `/admin/transactions?type=withdrawer&branchId=${shop.branchId}&search=shayo`,
        shop.admin,
      )
      .expect(200);
    expect(body).toMatchObject({
      data: [
        {
          customer: { id: shop.owner.id },
          branch: { id: shop.branchId, restaurantName: 'Chez Shayo' },
        },
      ],
    });
  });

  it('lists restaurants with their owner and branches', async () => {
    const orphan = await app
      .call('post', '/admin/restaurants', shop.admin, { name: 'Sans patron' })
      .expect(201);
    const { body } = await app
      .call('get', '/admin/restaurants?limit=100', shop.admin)
      .expect(200);
    const { data } = body as {
      data: { id: number; branchCount: number; owner: { id: string } | null }[];
    };
    const find = (id: number) => data.find((row) => row.id === id);
    expect(find(shop.restaurantId)).toMatchObject({
      branchCount: 1,
      owner: { id: shop.owner.id },
    });
    const { id } = orphan.body as { id: number };
    expect(find(id)).toMatchObject({ branchCount: 0, owner: null });
  });

  it('tells the branch which dish or drink a review is about', async () => {
    const user = await app.createAccount();
    await app.deliverOrder(user, shop);
    const scores = { quality: 4, quantity: 4, presentation: 4 };
    for (const [type, id, name] of [
      ['dish', { dishId: shop.dishId }, /^Ndole /],
      ['drink', { drinkId: shop.drinkId }, /^Foléré /],
    ] as const) {
      const itemName = expect.stringMatching(name) as string;
      const sent = await app
        .call('post', `/reviews/${type}`, user, { ...id, ...scores })
        .expect(201);
      expect(sent.body).toMatchObject({ itemName });
      const { body } = await app
        .call('get', `/branch-admin/reviews?type=${type}`, shop.owner)
        .expect(200);
      expect(body).toMatchObject({ data: [{ ...id, itemName }] });
    }
  });
});
