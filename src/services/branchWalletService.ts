import { Injectable } from '@nestjs/common';
import { BranchWalletResponseDto } from '../dto/branchWalletResponseDto';
import { PaginatedDto } from '../dto/paginatedDto';
import { PaginationQueryDto } from '../dto/paginationQueryDto';
import { PrismaService } from './prismaService';

@Injectable()
export class BranchWalletService {
  constructor(private readonly prisma: PrismaService) {}

  async getForBranch(branchId: number): Promise<BranchWalletResponseDto> {
    const row = await this.prisma.branchWallet.findUniqueOrThrow({
      where: { branchId },
    });
    return BranchWalletResponseDto.from(row);
  }

  /** The totals cover every branch, whatever the page. */
  async getForRestaurant(restaurantId: number, query: PaginationQueryDto) {
    const where = { restaurantId };
    const [totals, rows, total] = await this.prisma.$transaction([
      this.prisma.branchWallet.aggregate({
        where,
        _sum: {
          currentBalance: true,
          totalEarned: true,
          totalSpent: true,
          pendingBalance: true,
        },
      }),
      this.prisma.branchWallet.findMany({
        where,
        orderBy: { branchId: 'asc' },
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
      branches: new PaginatedDto(
        rows.map((row) => BranchWalletResponseDto.from(row)),
        total,
        query,
      ),
    };
  }
}
