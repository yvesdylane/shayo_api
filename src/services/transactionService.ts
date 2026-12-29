import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { AdminTransactionQueryDto } from '../dto/adminTransactionQueryDto';
import { AdminTransactionResponseDto } from '../dto/adminTransactionResponseDto';
import { PaginatedDto } from '../dto/paginatedDto';
import { ReviewTransactionDto } from '../dto/reviewTransactionDto';
import { TopUpBonusConfigDto } from '../dto/topUpBonusConfigDto';
import { TransactionResponseDto } from '../dto/transactionResponseDto';
import type { AdminModel } from '../models/adminModel';
import { TransactionModel } from '../models/transactionModel';
import { UserNotificationModel } from '../models/userNotificationModel';
import { inDays } from '../utils/dates';
import { amountToPoints } from '../utils/points';
import {
  PENDING_TRANSACTION,
  transactionFilter,
} from '../utils/transactionFilter';
import { NotificationService } from './notificationService';
import { PrismaService } from './prismaService';
import { PromotionService } from './promotionService';
import { SystemSettingService } from './systemSettingService';
import { WalletService } from './walletService';

@Injectable()
export class TransactionService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly wallets: WalletService,
    private readonly promotions: PromotionService,
    private readonly settings: SystemSettingService,
    private readonly notifications: NotificationService,
  ) {}

  async list(query: AdminTransactionQueryDto) {
    const where: Prisma.TransactionWhereInput = {
      ...transactionFilter(query),
      userId: query.userId,
      branchId: query.branchId,
      ...(query.search && this.matching(query.search)),
    };
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.transaction.findMany({
        where,
        include: { user: true, branch: { include: { restaurant: true } } },
        orderBy: { id: 'desc' },
        skip: query.skip,
        take: query.limit,
      }),
      this.prisma.transaction.count({ where }),
    ]);
    return new PaginatedDto(
      rows.map((row) => AdminTransactionResponseDto.from(row)),
      total,
      query,
    );
  }

  /** Accepts a top-up and credits its points, or rejects it. */
  async review(
    admin: AdminModel,
    id: bigint,
    dto: ReviewTransactionDto,
  ): Promise<TransactionResponseDto> {
    const row = await this.prisma.$transaction(async (tx) => {
      const found = await tx.transaction.findFirst({
        where: { id, type: 'top_up' },
      });
      if (!found) throw new NotFoundException('Top-up not found');
      const topUp = new TransactionModel(found);
      if (topUp.userId === admin.userId) {
        throw new ForbiddenException('Another admin must review your top-up');
      }

      // Only one request can take the transaction out of the pending state
      const now = new Date();
      const { count } = await tx.transaction.updateMany({
        where: { id, ...PENDING_TRANSACTION },
        data: dto.approve
          ? { isVerified: true, verifiedAt: now, reason: dto.reason }
          : { rejectedAt: now, reason: dto.reason },
      });
      if (count === 0) {
        throw new ConflictException('This transaction was already processed');
      }

      const content = dto.approve
        ? await this.credit(tx, topUp)
        : `Your top-up of ${topUp.amount.toString()} FCFA was rejected: ${dto.reason}`;
      await this.notifications.notifyUser(
        tx,
        new UserNotificationModel({ userId: topUp.userId, content }),
      );
      return tx.transaction.findUniqueOrThrow({ where: { id } });
    });
    return TransactionResponseDto.from(row);
  }

  private matching(search: string): Prisma.TransactionWhereInput {
    const text = { contains: search, mode: 'insensitive' as const };
    return {
      OR: [
        { trxId: text },
        {
          user: {
            OR: [
              { userName: text },
              { firstName: text },
              { surName: text },
              { phone: text },
            ],
          },
        },
        { branch: { OR: [{ name: text }, { restaurant: { name: text } }] } },
      ],
    };
  }

  /** Credits the points and the running bonus. Returns the news for the user. */
  private async credit(
    tx: Prisma.TransactionClient,
    topUp: TransactionModel,
  ): Promise<string> {
    const { conversionRate } = await this.settings.get(tx);
    const points = amountToPoints(topUp.amount, conversionRate);
    const bonus = await this.promotions.best(
      tx,
      'top_up_bonus',
      topUp.amount,
      points,
    );
    const days = (bonus?.promotion.config as TopUpBonusConfigDto | undefined)
      ?.expiresInDays;

    if (bonus && days) {
      await this.wallets.credit(tx, topUp.userId, points);
      await this.wallets.grant(tx, [topUp.userId], {
        amount: bonus.points,
        expiresAt: inDays(days),
        source: bonus.promotion.name,
      });
    } else {
      await this.wallets.credit(
        tx,
        topUp.userId,
        points + (bonus?.points ?? 0),
      );
    }
    return bonus
      ? `You received ${points} points, plus a bonus of ${bonus.points}`
      : `You received ${points} points`;
  }
}
