import {
  BadRequestException,
  ConflictException,
  HttpException,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PaginatedDto } from '../dto/paginatedDto';
import { SpecialPointGrantResponseDto } from '../dto/specialPointGrantResponseDto';
import { SystemSettingResponseDto } from '../dto/systemSettingResponseDto';
import { TopUpDto } from '../dto/topUpDto';
import { TransactionQueryDto } from '../dto/transactionQueryDto';
import { TransactionResponseDto } from '../dto/transactionResponseDto';
import { UserWalletResponseDto } from '../dto/userWalletResponseDto';
import type { PaymentModel } from '../models/paymentModel';
import { SpecialPointGrantModel } from '../models/specialPointGrantModel';
import { TransactionModel } from '../models/transactionModel';
import { UserWalletModel } from '../models/userWalletModel';
import { amountToPoints } from '../utils/points';
import { transactionFilter } from '../utils/transactionFilter';
import { PrismaService } from './prismaService';
import { SystemSettingService } from './systemSettingService';

/** How many points of one grant were spent on an order. */
export type GrantUsage = { grantId: number; points: number };

@Injectable()
export class WalletService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly settings: SystemSettingService,
  ) {}

  async getWallet(userId: string) {
    const wallet = new UserWalletModel(
      await this.prisma.userWallet.upsert({
        where: { userId },
        create: new UserWalletModel({ userId }),
        update: {},
      }),
    );
    const grants = await this.prisma.specialPointGrant.findMany({
      where: this.usableGrants(wallet),
      orderBy: { expiresAt: 'asc' },
    });
    return {
      ...UserWalletResponseDto.from(wallet),
      specialPoint: grants.reduce((sum, grant) => sum + grant.remaining, 0),
      specialPointGrants: grants.map((grant) =>
        SpecialPointGrantResponseDto.from(grant),
      ),
      topUp: SystemSettingResponseDto.from(await this.settings.get()),
    };
  }

  /**
   * Records money that the user sent to the platform number. The points arrive
   * once an admin has checked the transaction id with the operator.
   */
  async topUp(userId: string, dto: TopUpDto): Promise<TransactionResponseDto> {
    const { conversionRate } = await this.settings.get();
    const amount = new Prisma.Decimal(dto.amount);
    if (amountToPoints(amount, conversionRate) < 1) {
      throw new BadRequestException(
        `The smallest top-up is ${conversionRate} FCFA`,
      );
    }

    const known = await this.prisma.transaction.findUnique({
      where: { trxId: dto.trxId },
    });
    if (known) {
      throw new ConflictException('This transaction was already submitted');
    }

    const transaction = new TransactionModel({
      userId,
      provider: dto.provider,
      amount,
      phone: dto.phone,
      trxId: dto.trxId,
      type: 'top_up',
    });
    const row = await this.prisma.transaction.create({ data: transaction });
    return TransactionResponseDto.from(row);
  }

  async listTransactions(userId: string, query: TransactionQueryDto) {
    // Payouts are made by a branch, so they are not part of a personal wallet
    const where = { ...transactionFilter(query), userId, branchId: null };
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

  async credit(tx: Prisma.TransactionClient, userId: string, points: number) {
    const wallet = await this.lock(tx, userId);
    await tx.userWallet.update({
      where: { id: wallet.id },
      data: {
        currentPoint: { increment: points },
        lifetimePoint: { increment: points },
      },
    });
  }

  /** Gives the same expiring points to one or many users. */
  async grant(
    tx: Prisma.TransactionClient,
    userIds: string[],
    grant: Pick<SpecialPointGrantModel, 'amount' | 'expiresAt' | 'source'>,
  ) {
    await tx.userWallet.createMany({
      data: userIds.map((userId) => new UserWalletModel({ userId })),
      skipDuplicates: true,
    });
    await tx.userWallet.updateMany({
      where: { userId: { in: userIds } },
      data: { lifetimePoint: { increment: grant.amount } },
    });
    const wallets = await tx.userWallet.findMany({
      where: { userId: { in: userIds } },
    });
    await tx.specialPointGrant.createMany({
      data: wallets.map(
        (wallet) =>
          new SpecialPointGrantModel({
            ...grant,
            walletId: wallet.id,
            remaining: grant.amount,
          }),
      ),
    });
  }

  /** Takes points from a wallet, starting with those that expire first. */
  async spend(
    tx: Prisma.TransactionClient,
    userId: string,
    points: number,
  ): Promise<GrantUsage[]> {
    const wallet = await this.lock(tx, userId);
    const grants = await tx.specialPointGrant.findMany({
      where: this.usableGrants(wallet),
      orderBy: [{ expiresAt: 'asc' }, { id: 'asc' }],
    });

    const usage: GrantUsage[] = [];
    let missing = points;
    for (const grant of grants) {
      if (missing === 0) break;
      const used = Math.min(grant.remaining, missing);
      usage.push({ grantId: grant.id, points: used });
      missing -= used;
    }
    if (missing > wallet.currentPoint) {
      throw new HttpException('Not enough points', HttpStatus.PAYMENT_REQUIRED);
    }

    for (const { grantId, points: used } of usage) {
      await tx.specialPointGrant.update({
        where: { id: grantId },
        data: { remaining: { decrement: used } },
      });
    }
    await tx.userWallet.update({
      where: { id: wallet.id },
      data: { currentPoint: { decrement: missing } },
    });
    return usage;
  }

  /**
   * Puts points back exactly where they came from. Special points keep their
   * expiry date, so cancelling an order cannot make them last longer.
   */
  async refund(
    tx: Prisma.TransactionClient,
    payment: Pick<PaymentModel, 'userId' | 'points'>,
    usage: GrantUsage[],
  ) {
    const wallet = await this.lock(tx, payment.userId);
    let special = 0;
    for (const { grantId, points } of usage) {
      await tx.specialPointGrant.update({
        where: { id: grantId },
        data: { remaining: { increment: points } },
      });
      special += points;
    }
    await tx.userWallet.update({
      where: { id: wallet.id },
      data: { currentPoint: { increment: (payment.points ?? 0) - special } },
    });
  }

  /** Locks the wallet row, so concurrent orders cannot spend points twice. */
  private async lock(
    tx: Prisma.TransactionClient,
    userId: string,
  ): Promise<UserWalletModel> {
    await tx.userWallet.createMany({
      data: [new UserWalletModel({ userId })],
      skipDuplicates: true,
    });
    await tx.$queryRaw`SELECT id FROM user_wallet WHERE user_id = ${userId}::uuid FOR UPDATE`;
    return new UserWalletModel(
      await tx.userWallet.findUniqueOrThrow({ where: { userId } }),
    );
  }

  private usableGrants(wallet: UserWalletModel) {
    return {
      walletId: wallet.id,
      remaining: { gt: 0 },
      expiresAt: { gt: new Date() },
    } satisfies Prisma.SpecialPointGrantWhereInput;
  }
}
