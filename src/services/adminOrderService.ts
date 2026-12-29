import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { AdminOrderQueryDto } from '../dto/adminOrderQueryDto';
import { AdminOrderResponseDto } from '../dto/adminOrderResponseDto';
import { CancelOrderDto } from '../dto/cancelOrderDto';
import { PaginatedDto } from '../dto/paginatedDto';
import type { AdminModel } from '../models/adminModel';
import { ORDER_DETAILS } from '../utils/orderDetails';
import { ORDER_STAGE_STATUSES } from '../utils/orderStages';
import { OrderService } from './orderService';
import { PrismaService } from './prismaService';

const ADMIN_ORDER_DETAILS = {
  ...ORDER_DETAILS,
  user: true,
  branch: { include: { restaurant: true } },
} satisfies Prisma.OrderInclude;

const MAX_BIGINT = 9_223_372_036_854_775_807n;

/** Every order of the platform. */
@Injectable()
export class AdminOrderService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly orders: OrderService,
  ) {}

  async list(query: AdminOrderQueryDto) {
    const statuses = query.stage && ORDER_STAGE_STATUSES[query.stage];
    const where: Prisma.OrderWhereInput = {
      status: query.status ?? (statuses && { in: statuses }),
      createdAt: { gte: query.from, lte: query.to },
      userId: query.userId,
      branchId: query.branchId,
      branch: query.restaurantId
        ? { restaurantId: query.restaurantId }
        : undefined,
      ...(query.search && this.matching(query.search)),
    };
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.order.findMany({
        where,
        include: ADMIN_ORDER_DETAILS,
        orderBy: { id: 'desc' },
        skip: query.skip,
        take: query.limit,
      }),
      this.prisma.order.count({ where }),
    ]);
    return new PaginatedDto(
      rows.map((row) => AdminOrderResponseDto.from(row)),
      total,
      query,
    );
  }

  async get(id: bigint): Promise<AdminOrderResponseDto> {
    const row = await this.prisma.order.findUnique({
      where: { id },
      include: ADMIN_ORDER_DETAILS,
    });
    if (!row) throw new NotFoundException('Order not found');
    return AdminOrderResponseDto.from(row);
  }

  async cancel(
    admin: AdminModel,
    id: bigint,
    dto: CancelOrderDto,
  ): Promise<AdminOrderResponseDto> {
    await this.orders.cancelByAdmin(admin, id, dto);
    return this.get(id);
  }

  private matching(search: string): Prisma.OrderWhereInput {
    const number = /^#?(\d{1,19})$/.exec(search);
    if (number && BigInt(number[1]) <= MAX_BIGINT) {
      return { id: BigInt(number[1]) };
    }

    const text = { contains: search, mode: 'insensitive' as const };
    return {
      OR: [
        { user: { userName: text } },
        { user: { firstName: text } },
        { user: { surName: text } },
        { user: { email: text } },
        { branch: { name: text } },
        { branch: { restaurant: { name: text } } },
      ],
    };
  }
}
