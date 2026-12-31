import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { BranchOrderResponseDto } from '../dto/branchOrderResponseDto';
import { CancelOrderDto } from '../dto/cancelOrderDto';
import { CreateOrderDto } from '../dto/createOrderDto';
import type { OrderItemDto } from '../dto/orderItemDto';
import { OrderQueryDto } from '../dto/orderQueryDto';
import { PaginatedDto } from '../dto/paginatedDto';
import { UpdateOrderStatusDto } from '../dto/updateOrderStatusDto';
import { UserOrderQueryDto } from '../dto/userOrderQueryDto';
import { UserOrderResponseDto } from '../dto/userOrderResponseDto';
import type { AdminModel } from '../models/adminModel';
import { BranchNotificationModel } from '../models/branchNotificationModel';
import { BranchWalletModel } from '../models/branchWalletModel';
import { OrderDishModel } from '../models/orderDishModel';
import { OrderDrinkModel } from '../models/orderDrinkModel';
import { OrderModel } from '../models/orderModel';
import { PaymentModel } from '../models/paymentModel';
import { UserNotificationModel } from '../models/userNotificationModel';
import { ORDER_DETAILS } from '../utils/orderDetails';
import { ORDER_STAGE_STATUSES } from '../utils/orderStages';
import { canMoveOrder } from '../utils/orderTransitions';
import { priceToPoints } from '../utils/points';
import { NotificationService } from './notificationService';
import { PrismaService } from './prismaService';
import { PromotionService } from './promotionService';
import { SystemSettingService } from './systemSettingService';
import { GrantUsage, WalletService } from './walletService';

const USER_ORDER_DETAILS = {
  ...ORDER_DETAILS,
  branch: { include: { restaurant: true } },
} satisfies Prisma.OrderInclude;

const BRANCH_ORDER_DETAILS = {
  ...ORDER_DETAILS,
  user: {
    select: { userName: true, firstName: true, surName: true, phone: true },
  },
} satisfies Prisma.OrderInclude;

const MAX_TOTAL = 99_999_999.99;

/** What an order line needs to know about a dish or a drink. */
interface PricedItem {
  id: number;
  name: string;
  price: Prisma.Decimal;
  isAvailable: boolean;
}

@Injectable()
export class OrderService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly wallets: WalletService,
    private readonly promotions: PromotionService,
    private readonly settings: SystemSettingService,
    private readonly notifications: NotificationService,
  ) {}

  /**
   * Places and pays an order in one transaction. A client that repeats a
   * request with the same idempotency key gets the first order back.
   */
  async place(
    userId: string,
    dto: CreateOrderDto,
    idempotencyKey: string | null,
  ): Promise<UserOrderResponseDto> {
    const repeated = await this.findByKey(userId, idempotencyKey);
    if (repeated) return repeated;

    try {
      const id = await this.prisma.$transaction((tx) =>
        this.placeIn(tx, userId, dto, idempotencyKey),
      );
      return await this.findOne({ id });
    } catch (error) {
      // The same request arrived twice at the same time and the other one won
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        const winner = await this.findByKey(userId, idempotencyKey);
        if (winner) return winner;
      }
      throw error;
    }
  }

  getForUser(userId: string, id: bigint): Promise<UserOrderResponseDto> {
    return this.findOne({ id, userId });
  }

  async getForBranch(
    branchId: number,
    id: bigint,
  ): Promise<BranchOrderResponseDto> {
    const row = await this.prisma.order.findFirst({
      where: { id, branchId },
      include: BRANCH_ORDER_DETAILS,
    });
    if (!row) throw new NotFoundException('Order not found');
    return BranchOrderResponseDto.from(row);
  }

  async listForUser(userId: string, query: UserOrderQueryDto) {
    const { open } = ORDER_STAGE_STATUSES;
    const where: Prisma.OrderWhereInput = {
      AND: [
        this.matching({ userId }, query),
        query.isOpen === undefined
          ? {}
          : { status: query.isOpen ? { in: open } : { notIn: open } },
      ],
    };
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.order.findMany({
        where,
        include: USER_ORDER_DETAILS,
        orderBy: { id: 'desc' },
        skip: query.skip,
        take: query.limit,
      }),
      this.prisma.order.count({ where }),
    ]);
    return new PaginatedDto(
      rows.map((row) => UserOrderResponseDto.from(row)),
      total,
      query,
    );
  }

  listForBranch(branchId: number, query: OrderQueryDto) {
    return this.listForStaff({ branchId }, query);
  }

  listForRestaurant(
    restaurantId: number,
    branchId: number | undefined,
    query: OrderQueryDto,
  ) {
    return this.listForStaff({ branchId, branch: { restaurantId } }, query);
  }

  async cancel(userId: string, id: bigint): Promise<UserOrderResponseDto> {
    await this.prisma.$transaction(async (tx) => {
      const { count } = await tx.order.updateMany({
        where: { id, userId, status: 'pending' },
        data: { status: 'cancelled' },
      });
      if (count === 0) {
        const order = await tx.order.findFirst({ where: { id, userId } });
        if (!order) throw new NotFoundException('Order not found');
        throw new ConflictException('Only a pending order can be cancelled');
      }

      const order = await this.refund(tx, id);
      if (order.branchId) {
        await this.notifications.notifyBranch(
          tx,
          new BranchNotificationModel({
            branchId: order.branchId,
            content: `Order #${id} was cancelled by the customer`,
          }),
        );
      }
    });
    return this.findOne({ id });
  }

  /**
   * A platform admin can stop any order that was not delivered yet. After that
   * the money belongs to the branch, which may already have withdrawn it.
   */
  async cancelByAdmin(
    admin: AdminModel,
    id: bigint,
    dto: CancelOrderDto,
  ): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const row = await tx.order.findUnique({ where: { id } });
      if (!row) throw new NotFoundException('Order not found');
      if (row.userId === admin.userId) {
        throw new ForbiddenException('Another admin must cancel your order');
      }

      // Only one request can take the order out of the open statuses
      const { count } = await tx.order.updateMany({
        where: { id, status: { in: ORDER_STAGE_STATUSES.open } },
        data: { status: 'cancelled' },
      });
      if (count === 0) {
        throw new ConflictException(
          'Only an order that was not delivered can be cancelled',
        );
      }

      const order = await this.refund(tx, id);
      if (order.userId) {
        await this.notifications.notifyUser(
          tx,
          new UserNotificationModel({
            userId: order.userId,
            content: `Your order #${id} was cancelled by Shayo: ${dto.reason}`,
          }),
        );
      }
      if (order.branchId) {
        await this.notifications.notifyBranch(
          tx,
          new BranchNotificationModel({
            branchId: order.branchId,
            content: `Order #${id} was cancelled by Shayo: ${dto.reason}`,
          }),
        );
      }
    });
  }

  async updateStatus(
    branchId: number,
    id: bigint,
    dto: UpdateOrderStatusDto,
  ): Promise<BranchOrderResponseDto> {
    await this.prisma.$transaction(async (tx) => {
      const row = await tx.order.findFirst({ where: { id, branchId } });
      if (!row) throw new NotFoundException('Order not found');

      const order = new OrderModel(row);
      if (!canMoveOrder(order.status, dto.status, order.isDelivery)) {
        throw new ConflictException(
          `An order cannot go from ${order.status} to ${dto.status}`,
        );
      }

      // Only succeeds if nobody changed the order since it was read
      const { count } = await tx.order.updateMany({
        where: { id, status: order.status },
        data: { status: dto.status },
      });
      if (count === 0) {
        throw new ConflictException('The order was just updated, reload it');
      }

      if (dto.status === 'cancelled') await this.refund(tx, id);
      if (dto.status === 'delivered') await this.settle(tx, order);
      if (order.userId) {
        await this.notifications.notifyUser(
          tx,
          new UserNotificationModel({
            userId: order.userId,
            content: `Your order #${id} is now ${dto.status.replaceAll('_', ' ')}`,
          }),
        );
      }
    });
    return this.getForBranch(branchId, id);
  }

  private async placeIn(
    tx: Prisma.TransactionClient,
    userId: string,
    dto: CreateOrderDto,
    idempotencyKey: string | null,
  ): Promise<bigint> {
    if (dto.dishes.length + dto.drinks.length === 0) {
      throw new BadRequestException('Order at least one dish or drink');
    }
    const branch = await tx.restaurantBranch.findFirst({
      where: { id: dto.branchId, restaurant: { isVerified: true } },
    });
    if (!branch) throw new NotFoundException('Branch not found');

    const dishes = this.priceLines(
      dto.dishes,
      await this.loadDishes(tx, dto),
      'dish',
    );
    const drinks = this.priceLines(
      dto.drinks,
      await this.loadDrinks(tx, dto),
      'drink',
    );
    const totalPrice = [...dishes, ...drinks].reduce(
      (sum, line) => sum.add(line.totalPrice),
      new Prisma.Decimal(0),
    );
    if (totalPrice.greaterThan(MAX_TOTAL)) {
      throw new BadRequestException('This order is too large');
    }

    const { conversionRate } = await this.settings.get(tx);
    const fullPoints = priceToPoints(totalPrice, conversionRate);
    // The platform pays for promotions, so a restaurant that orders from itself
    // at a lower price would be paid the difference
    const isOwnRestaurant = await tx.restaurantUser.findFirst({
      where: { userId, restaurantId: branch.restaurantId },
    });
    const promotion = isOwnRestaurant
      ? null
      : await this.promotions.best(
          tx,
          'order_deduction',
          totalPrice,
          fullPoints,
        );
    const deduction = Math.min(promotion?.points ?? 0, fullPoints);
    const points = fullPoints - deduction;
    const usage = await this.wallets.spend(tx, userId, points);

    const order = new OrderModel(
      await tx.order.create({
        data: new OrderModel({
          userId,
          branchId: branch.id,
          totalPrice,
          isDelivery: dto.isDelivery,
          deliveryAddress: dto.isDelivery ? dto.deliveryAddress : null,
          specialInstructions: dto.specialInstructions,
          idempotencyKey,
        }),
      }),
    );
    await tx.orderDish.createMany({
      data: dishes.map(
        ({ itemId, ...line }) =>
          new OrderDishModel({ ...line, orderId: order.id, dishId: itemId }),
      ),
    });
    await tx.orderDrink.createMany({
      data: drinks.map(
        ({ itemId, ...line }) =>
          new OrderDrinkModel({ ...line, orderId: order.id, drinkId: itemId }),
      ),
    });
    await tx.payment.create({
      data: new PaymentModel({
        userId,
        orderId: order.id,
        points,
        deduction,
        reason: promotion?.promotion.name,
        specialPointUsage: usage,
      }),
    });

    // The branch earns the full price: promotions are paid by the platform.
    // The money stays pending until the order is delivered.
    await tx.branchWallet.upsert({
      where: { branchId: branch.id },
      create: new BranchWalletModel({
        branchId: branch.id,
        restaurantId: branch.restaurantId,
        pendingBalance: totalPrice,
      }),
      update: { pendingBalance: { increment: totalPrice } },
    });
    await this.notifications.notifyBranch(
      tx,
      new BranchNotificationModel({
        branchId: branch.id,
        content: `New order #${order.id}`,
      }),
    );
    return order.id;
  }

  private async loadDishes(
    tx: Prisma.TransactionClient,
    dto: CreateOrderDto,
  ): Promise<PricedItem[]> {
    const rows = await tx.branchDish.findMany({
      where: {
        branchId: dto.branchId,
        id: { in: dto.dishes.map((item) => item.id) },
      },
      include: { restaurantDish: { include: { dish: true } } },
    });
    return rows.map(({ restaurantDish, ...row }) => ({
      id: row.id,
      name: restaurantDish.dish.name,
      price: row.price ?? restaurantDish.price,
      isAvailable: row.isAvailable && restaurantDish.isAvailable,
    }));
  }

  private async loadDrinks(
    tx: Prisma.TransactionClient,
    dto: CreateOrderDto,
  ): Promise<PricedItem[]> {
    const rows = await tx.branchDrink.findMany({
      where: {
        branchId: dto.branchId,
        id: { in: dto.drinks.map((item) => item.id) },
      },
      include: { restaurantDrink: { include: { drink: true } } },
    });
    return rows.map(({ restaurantDrink, ...row }) => ({
      id: row.id,
      name: restaurantDrink.drink.name,
      price: row.price ?? restaurantDrink.price,
      isAvailable: row.isAvailable && restaurantDrink.isAvailable,
    }));
  }

  private priceLines(
    items: OrderItemDto[],
    menu: PricedItem[],
    kind: 'dish' | 'drink',
  ) {
    const byId = new Map(menu.map((item) => [item.id, item]));
    return items.map(({ id, quantity }) => {
      const item = byId.get(id);
      if (!item) {
        throw new BadRequestException(`This branch has no ${kind} ${id}`);
      }
      if (!item.isAvailable) {
        throw new ConflictException(`${item.name} is not available`);
      }
      return {
        itemId: id,
        quantity,
        unitPrice: item.price,
        totalPrice: item.price.mul(quantity),
      };
    });
  }

  /** Gives the points back and takes the money off the branch wallet. */
  private async refund(
    tx: Prisma.TransactionClient,
    id: bigint,
  ): Promise<OrderModel> {
    const { payment, ...row } = await tx.order.findUniqueOrThrow({
      where: { id },
      include: { payment: true },
    });
    const order = new OrderModel(row);
    if (payment) {
      await this.wallets.refund(
        tx,
        payment,
        (payment.specialPointUsage ?? []) as GrantUsage[],
      );
    }
    if (order.branchId) {
      await tx.branchWallet.update({
        where: { branchId: order.branchId },
        data: { pendingBalance: { decrement: order.totalPrice } },
      });
    }
    return order;
  }

  /** Moves the money of a delivered order to the balance the branch can use. */
  private async settle(tx: Prisma.TransactionClient, order: OrderModel) {
    if (!order.branchId) return;
    await tx.branchWallet.update({
      where: { branchId: order.branchId },
      data: {
        pendingBalance: { decrement: order.totalPrice },
        currentBalance: { increment: order.totalPrice },
        totalEarned: { increment: order.totalPrice },
      },
    });
  }

  private async findByKey(userId: string, idempotencyKey: string | null) {
    if (!idempotencyKey) return null;
    const row = await this.prisma.order.findUnique({
      where: { userId_idempotencyKey: { userId, idempotencyKey } },
      include: USER_ORDER_DETAILS,
    });
    return row && UserOrderResponseDto.from(row);
  }

  private async findOne(
    where: Prisma.OrderWhereInput,
  ): Promise<UserOrderResponseDto> {
    const row = await this.prisma.order.findFirst({
      where,
      include: USER_ORDER_DETAILS,
    });
    if (!row) throw new NotFoundException('Order not found');
    return UserOrderResponseDto.from(row);
  }

  /** Orders as a restaurant sees them. */
  private async listForStaff(
    scope: Prisma.OrderWhereInput,
    query: OrderQueryDto,
  ) {
    const where = this.matching(scope, query);
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.order.findMany({
        where,
        include: BRANCH_ORDER_DETAILS,
        orderBy: { id: 'desc' },
        skip: query.skip,
        take: query.limit,
      }),
      this.prisma.order.count({ where }),
    ]);
    return new PaginatedDto(
      rows.map((row) => BranchOrderResponseDto.from(row)),
      total,
      query,
    );
  }

  private matching(
    scope: Prisma.OrderWhereInput,
    query: OrderQueryDto,
  ): Prisma.OrderWhereInput {
    return {
      ...scope,
      status: query.status,
      createdAt: { gte: query.from, lte: query.to },
    };
  }
}
