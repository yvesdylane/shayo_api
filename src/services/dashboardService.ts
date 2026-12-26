import { Injectable } from '@nestjs/common';
import { DashboardResponseDto } from '../dto/dashboardResponseDto';
import { PENDING_TRANSACTION } from '../utils/transactionFilter';
import { PrismaService } from './prismaService';

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async get(): Promise<DashboardResponseDto> {
    const [
      users,
      restaurants,
      unverifiedRestaurants,
      branches,
      ordersByStatus,
      sales,
      pendingTopUps,
      pendingPayouts,
      wallets,
    ] = await this.prisma.$transaction([
      this.prisma.user.count(),
      this.prisma.restaurant.count(),
      this.prisma.restaurant.count({ where: { isVerified: false } }),
      this.prisma.restaurantBranch.count(),
      this.prisma.order.groupBy({
        by: ['status'],
        orderBy: { status: 'asc' },
        _count: { _all: true },
      }),
      this.prisma.order.aggregate({
        where: { status: { in: ['delivered', 'completed'] } },
        _sum: { totalPrice: true },
      }),
      this.prisma.transaction.count({
        where: { type: 'top_up', ...PENDING_TRANSACTION },
      }),
      this.prisma.transaction.count({
        where: { type: 'withdrawer', ...PENDING_TRANSACTION },
      }),
      this.prisma.userWallet.aggregate({ _sum: { currentPoint: true } }),
    ]);

    const dto = new DashboardResponseDto();
    dto.users = users;
    dto.restaurants = restaurants;
    dto.unverifiedRestaurants = unverifiedRestaurants;
    dto.branches = branches;
    for (const { status, _count } of ordersByStatus) {
      dto.ordersByStatus[status] = (_count as { _all: number })._all;
    }
    dto.totalSales = sales._sum.totalPrice?.toNumber() ?? 0;
    dto.pendingTopUps = pendingTopUps;
    dto.pendingPayouts = pendingPayouts;
    dto.pointsInCirculation = wallets._sum.currentPoint ?? 0;
    return dto;
  }
}
