import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import { PaginatedDto } from '../dto/paginatedDto';
import { PaginationQueryDto } from '../dto/paginationQueryDto';
import { ProcessPayoutDto } from '../dto/processPayoutDto';
import { RequestPayoutDto } from '../dto/requestPayoutDto';
import { TransactionResponseDto } from '../dto/transactionResponseDto';
import type { AdminModel } from '../models/adminModel';
import { BranchNotificationModel } from '../models/branchNotificationModel';
import { TransactionModel } from '../models/transactionModel';
import { PENDING_TRANSACTION } from '../utils/transactionFilter';
import { NotificationService } from './notificationService';
import { PrismaService } from './prismaService';

/**
 * A payout is a `withdrawer` transaction of a branch. It leaves the available
 * balance when it is requested, so the same money cannot be requested twice.
 */
@Injectable()
export class PayoutService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationService,
  ) {}

  async request(
    branchId: number,
    userId: string,
    dto: RequestPayoutDto,
  ): Promise<TransactionResponseDto> {
    const payout = new TransactionModel({
      userId,
      branchId,
      provider: dto.provider,
      amount: new Prisma.Decimal(dto.amount),
      phone: dto.phone,
      reason: dto.reason,
      type: 'withdrawer',
      // Replaced by the operator's id once the money has been sent
      trxId: `PAYOUT-${randomUUID()}`,
    });
    const row = await this.prisma.$transaction(async (tx) => {
      const { count } = await tx.branchWallet.updateMany({
        where: { branchId, currentBalance: { gte: payout.amount } },
        data: { currentBalance: { decrement: payout.amount } },
      });
      if (count === 0) {
        throw new ConflictException('The available balance is too low');
      }
      return tx.transaction.create({ data: payout });
    });
    return TransactionResponseDto.from(row);
  }

  listForBranch(branchId: number, query: PaginationQueryDto) {
    return this.list({ branchId }, query);
  }

  listPending(query: PaginationQueryDto) {
    return this.list(PENDING_TRANSACTION, query);
  }

  /** Records that the money was sent, or gives it back to the branch. */
  async process(
    admin: AdminModel,
    id: bigint,
    dto: ProcessPayoutDto,
  ): Promise<TransactionResponseDto> {
    const row = await this.prisma.$transaction(async (tx) => {
      const found = await tx.transaction.findFirst({
        where: { id, type: 'withdrawer' },
      });
      if (!found) throw new NotFoundException('Payout not found');
      const payout = new TransactionModel(found);
      if (payout.userId === admin.userId) {
        throw new ForbiddenException('Another admin must process your payout');
      }

      const now = new Date();
      const { count } = await tx.transaction.updateMany({
        where: { id, ...PENDING_TRANSACTION },
        data: dto.approve
          ? { isVerified: true, verifiedAt: now, trxId: dto.trxId }
          : { rejectedAt: now, reason: dto.reason },
      });
      if (count === 0) {
        throw new ConflictException('This payout was already processed');
      }

      if (payout.branchId) {
        await tx.branchWallet.update({
          where: { branchId: payout.branchId },
          data: dto.approve
            ? { totalSpent: { increment: payout.amount } }
            : { currentBalance: { increment: payout.amount } },
        });
        await this.notifications.notifyBranch(
          tx,
          new BranchNotificationModel({
            branchId: payout.branchId,
            content: dto.approve
              ? `Your payout of ${payout.amount.toString()} FCFA was sent`
              : `Your payout of ${payout.amount.toString()} FCFA was rejected: ${dto.reason}`,
          }),
        );
      }
      return tx.transaction.findUniqueOrThrow({ where: { id } });
    });
    return TransactionResponseDto.from(row);
  }

  private async list(
    scope: Prisma.TransactionWhereInput,
    query: PaginationQueryDto,
  ) {
    const where: Prisma.TransactionWhereInput = {
      ...scope,
      type: 'withdrawer',
    };
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.transaction.findMany({
        where,
        orderBy: { id: 'desc' },
        skip: query.skip,
        take: query.limit,
      }),
      this.prisma.transaction.count({ where }),
    ]);
    return new PaginatedDto(
      rows.map((row) => TransactionResponseDto.from(row)),
      total,
      query,
    );
  }
}
