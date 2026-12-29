import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { AdminWalletQueryDto } from '../dto/adminWalletQueryDto';
import { AdminWalletResponseDto } from '../dto/adminWalletResponseDto';
import { PaginatedDto } from '../dto/paginatedDto';
import { PENDING_TRANSACTION } from '../utils/transactionFilter';
import { PrismaService } from './prismaService';

@Injectable()
export class AdminWalletService {
  constructor(private readonly prisma: PrismaService) {}

  /** The totals cover every matching wallet, whatever the page. */
  async list(query: AdminWalletQueryDto) {
    const branch: Prisma.RestaurantBranchWhereInput = {
      restaurantId: query.restaurantId,
      ...(query.search && this.matching(query.search)),
    };
    const where: Prisma.BranchWalletWhereInput = { branch };
    const [totals, payouts, rows, total] = await this.prisma.$transaction([
      this.prisma.branchWallet.aggregate({
        where,
        _sum: {
          currentBalance: true,
          totalEarned: true,
          totalSpent: true,
          pendingBalance: true,
        },
      }),
      // Requested payouts have left the balance but were not sent yet
      this.prisma.transaction.aggregate({
        where: { type: 'withdrawer', branch, ...PENDING_TRANSACTION },
        _sum: { amount: true },
      }),
      this.prisma.branchWallet.findMany({
        where,
        include: { branch: { include: { restaurant: true } } },
        orderBy: [{ currentBalance: 'desc' }, { id: 'asc' }],
        skip: query.skip,
        take: query.limit,
      }),
      this.prisma.branchWallet.count({ where }),
    ]);
    const sum = totals._sum;
    return {
      currentBalance: sum.currentBalance?.toNumber() ?? 0,
      totalEarned: sum.totalEarned?.toNumber() ?? 0,
      totalSpent: sum.totalSpent?.toNumber() ?? 0,
      pendingBalance: sum.pendingBalance?.toNumber() ?? 0,
      pendingPayouts: payouts._sum.amount?.toNumber() ?? 0,
      wallets: new PaginatedDto(
        rows.map((row) => AdminWalletResponseDto.from(row)),
        total,
        query,
      ),
    };
  }

  private matching(search: string): Prisma.RestaurantBranchWhereInput {
    const text = { contains: search, mode: 'insensitive' as const };
    return { OR: [{ name: text }, { restaurant: { name: text } }] };
  }
}
