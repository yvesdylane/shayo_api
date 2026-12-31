import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { AdminPointGrantResponseDto } from '../dto/adminPointGrantResponseDto';
import { GrantPointsDto } from '../dto/grantPointsDto';
import { PaginatedDto } from '../dto/paginatedDto';
import { PointGrantQueryDto } from '../dto/pointGrantQueryDto';
import type { AdminModel } from '../models/adminModel';
import { UserNotificationModel } from '../models/userNotificationModel';
import { inDays } from '../utils/dates';
import { PrismaService } from './prismaService';
import { PromotionService } from './promotionService';
import { WalletService } from './walletService';

@Injectable()
export class PointGrantService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly wallets: WalletService,
    private readonly promotions: PromotionService,
  ) {}

  async list(query: PointGrantQueryDto) {
    const text = query.search && {
      contains: query.search,
      mode: 'insensitive' as const,
    };
    const where: Prisma.SpecialPointGrantWhereInput = {
      wallet: { userId: query.userId },
      ...(text && {
        OR: [
          { source: text },
          { wallet: { user: { userName: text } } },
          { wallet: { user: { firstName: text } } },
          { wallet: { user: { surName: text } } },
          { wallet: { user: { email: text } } },
        ],
      }),
    };
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.specialPointGrant.findMany({
        where,
        include: { wallet: { include: { user: true } } },
        orderBy: { id: 'desc' },
        skip: query.skip,
        take: query.limit,
      }),
      this.prisma.specialPointGrant.count({ where }),
    ]);
    return new PaginatedDto(
      rows.map((row) => AdminPointGrantResponseDto.from(row)),
      total,
      query,
    );
  }

  /** Gives special points to every user in the list, or to nobody. */
  async grant(admin: AdminModel, userIds: string[], dto: GrantPointsDto) {
    if (userIds.includes(admin.userId)) {
      throw new ForbiddenException('Another admin must give you points');
    }
    const { amount, expiresAt, source } = await this.resolve(dto);

    await this.prisma.$transaction(async (tx) => {
      const known = await tx.user.findMany({
        where: { id: { in: userIds } },
        select: { id: true },
      });
      if (known.length !== userIds.length) {
        const ids = new Set(known.map((user) => user.id));
        const missing = userIds.filter((id) => !ids.has(id));
        throw new NotFoundException(`Users not found: ${missing.join(', ')}`);
      }

      await this.wallets.grant(tx, userIds, { amount, expiresAt, source });
      await tx.userNotification.createMany({
        data: userIds.map(
          (userId) =>
            new UserNotificationModel({
              userId,
              content: `You received ${amount} special points, valid until ${expiresAt.toISOString().slice(0, 10)}`,
            }),
        ),
      });
    });
    return { users: userIds.length, points: amount, expiresAt, source };
  }

  private async resolve(dto: GrantPointsDto) {
    if (dto.promotionId !== undefined) {
      const { name, config } = await this.promotions.findGrant(dto.promotionId);
      return {
        amount: config.points,
        expiresAt: inDays(config.expiresInDays),
        source: dto.source ?? name,
      };
    }
    if (dto.expiresAt! <= new Date()) {
      throw new BadRequestException('expiresAt must be in the future');
    }
    return {
      amount: dto.points!,
      expiresAt: dto.expiresAt!,
      source: dto.source ?? null,
    };
  }
}
