import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { ThrottlerStorage } from '@nestjs/throttler';
import { OrderStatus, Prisma } from '@prisma/client';
import { randomBytes } from 'node:crypto';
import request from 'supertest';
import { configureApp } from '../src/config/configureApp';
import { AdminModel } from '../src/models/adminModel';
import { UserModel } from '../src/models/userModel';
import { UserWalletModel } from '../src/models/userWalletModel';
import { AppModule } from '../src/modules/appModule';
import { CodeDeliveryService } from '../src/services/codeDeliveryService';
import { PrismaService } from '../src/services/prismaService';
import { TokenService } from '../src/services/tokenService';
import { AdminRank } from '../src/types/ranks';

type Method = 'get' | 'post' | 'patch' | 'delete';

export interface Account {
  id: string;
  email: string;
  token: string;
}

/** Runs the real application against the test database. */
export class TestApp {
  /** The last code sent to each address. */
  readonly codes = new Map<string, string>();

  private constructor(
    readonly app: NestExpressApplication,
    readonly prisma: PrismaService,
  ) {}

  static async start({ throttle = false } = {}): Promise<TestApp> {
    const builder = Test.createTestingModule({ imports: [AppModule] });
    if (!throttle) {
      builder.overrideProvider(ThrottlerStorage).useValue({
        increment: () =>
          Promise.resolve({
            totalHits: 1,
            timeToExpire: 0,
            isBlocked: false,
            timeToBlockExpire: 0,
          }),
      });
    }
    const module = await builder.compile();
    const app = module.createNestApplication<NestExpressApplication>({
      logger: false,
    });
    configureApp(app);
    await app.init();

    const testApp = new TestApp(app, app.get(PrismaService));
    jest
      .spyOn(app.get(CodeDeliveryService), 'send')
      .mockImplementation((email, _purpose, code) => {
        testApp.codes.set(email, code);
      });
    return testApp;
  }

  stop() {
    return this.app.close();
  }

  call(method: Method, path: string, account?: Account, body?: object) {
    const call = request(this.app.getHttpServer())[method](path);
    if (account) call.set('Authorization', `Bearer ${account.token}`);
    return body ? call.send(body) : call;
  }

  async createAccount(fields: Partial<UserModel> = {}): Promise<Account> {
    const name = `u${randomBytes(6).toString('hex')}`;
    const user = await this.prisma.user.create({
      data: new UserModel({
        email: `${name}@example.com`,
        userName: name,
        isVerified: true,
        ...fields,
      }),
    });
    const token = this.app.get(TokenService).sign(user.id);
    return { id: user.id, email: user.email, token };
  }

  async createAdmin(rank: AdminRank = AdminRank.Super): Promise<Account> {
    const account = await this.createAccount();
    await this.prisma.admin.create({
      data: new AdminModel({ userId: account.id, rank }),
    });
    const token = this.app
      .get(TokenService)
      .sign(account.id, { isAdminSession: true });
    return { ...account, token };
  }

  async setPoints(account: Account, currentPoint: number) {
    await this.prisma.userWallet.upsert({
      where: { userId: account.id },
      create: new UserWalletModel({ userId: account.id, currentPoint }),
      update: { currentPoint },
    });
  }

  /** A verified restaurant with one branch, one dish and one drink. */
  async createRestaurant() {
    const admin = await this.createAdmin();
    const owner = await this.createAccount();
    const restaurant = await this.call('post', '/admin/restaurants', admin, {
      name: 'Chez Shayo',
      isVerified: true,
      ownerId: owner.id,
    }).expect(201);
    const branch = await this.call(
      'post',
      '/restaurant-admin/branches',
      owner,
      { name: 'Bastos' },
    ).expect(201);
    const suffix = randomBytes(4).toString('hex');
    const dish = await this.call('post', '/restaurant-admin/dishes', owner, {
      name: `Ndole ${suffix}`,
      type: 'main_course',
      price: 2500,
    }).expect(201);
    const drink = await this.call('post', '/restaurant-admin/drinks', owner, {
      name: `Foléré ${suffix}`,
      type: 'juice',
      price: 500,
    }).expect(201);

    const branchId = (branch.body as { id: number }).id;
    const menu = await this.call('get', `/branches/${branchId}/menu`).expect(
      200,
    );
    const { dishes, drinks } = menu.body as Record<
      'dishes' | 'drinks',
      { data: { id: number }[] }
    >;
    return {
      admin,
      owner,
      restaurantId: (restaurant.body as { id: number }).id,
      branchId,
      restaurantDishId: (dish.body as { id: number }).id,
      restaurantDrinkId: (drink.body as { id: number }).id,
      dishId: dishes.data[0].id,
      drinkId: drinks.data[0].id,
    };
  }

  /** An order that the customer has received. */
  async deliverOrder(
    account: Account,
    shop: { branchId: number; dishId?: number; drinkId?: number },
    status: OrderStatus = 'delivered',
  ) {
    const line = {
      quantity: 1,
      unitPrice: 1000,
      totalPrice: 1000,
    };
    return this.prisma.order.create({
      data: {
        userId: account.id,
        branchId: shop.branchId,
        totalPrice: 1000,
        status,
        orderDishes: shop.dishId
          ? { create: { ...line, dishId: shop.dishId } }
          : undefined,
        orderDrinks: shop.drinkId
          ? { create: { ...line, drinkId: shop.drinkId } }
          : undefined,
      },
    });
  }

  async branchWallet(branchId: number) {
    const wallet = await this.prisma.branchWallet.findUniqueOrThrow({
      where: { branchId },
    });
    const number = (value: Prisma.Decimal) => value.toNumber();
    return {
      current: number(wallet.currentBalance),
      pending: number(wallet.pendingBalance),
      earned: number(wallet.totalEarned),
      spent: number(wallet.totalSpent),
    };
  }
}
