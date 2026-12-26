import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, PromotionType } from '@prisma/client';
import { ClassConstructor, plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { CreatePromotionDto } from '../dto/createPromotionDto';
import { OrderDeductionConfigDto } from '../dto/orderDeductionConfigDto';
import { PaginatedDto } from '../dto/paginatedDto';
import { PromotionQueryDto } from '../dto/promotionQueryDto';
import { PromotionResponseDto } from '../dto/promotionResponseDto';
import { SpecialPointGrantConfigDto } from '../dto/specialPointGrantConfigDto';
import { TopUpBonusConfigDto } from '../dto/topUpBonusConfigDto';
import { UpdatePromotionDto } from '../dto/updatePromotionDto';
import { PromotionModel } from '../models/promotionModel';
import { promotionPoints } from '../utils/points';
import { PrismaService } from './prismaService';

const CONFIG_DTOS: Record<PromotionType, ClassConstructor<object>> = {
  top_up_bonus: TopUpBonusConfigDto,
  order_deduction: OrderDeductionConfigDto,
  special_point_grant: SpecialPointGrantConfigDto,
};

@Injectable()
export class PromotionService {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: PromotionQueryDto) {
    const where = { type: query.type, isActive: query.isActive };
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.promotion.findMany({
        where,
        orderBy: { id: 'desc' },
        skip: query.skip,
        take: query.limit,
      }),
      this.prisma.promotion.count({ where }),
    ]);
    return new PaginatedDto(
      rows.map((row) => PromotionResponseDto.from(this.toModel(row))),
      total,
      query,
    );
  }

  async create(dto: CreatePromotionDto): Promise<PromotionResponseDto> {
    const promotion = new PromotionModel({
      ...dto,
      config: this.parseConfig(dto.type, dto.config),
    });
    this.assertPeriod(promotion);
    const row = await this.prisma.promotion.create({ data: promotion });
    return PromotionResponseDto.from(this.toModel(row));
  }

  async update(
    id: number,
    dto: UpdatePromotionDto,
  ): Promise<PromotionResponseDto> {
    const current = await this.prisma.promotion.findUnique({ where: { id } });
    if (!current) throw new NotFoundException('Promotion not found');

    this.assertPeriod({
      startDate: dto.startDate ?? current.startDate,
      endDate: dto.endDate === undefined ? current.endDate : dto.endDate,
    });
    const row = await this.prisma.promotion.update({
      where: { id },
      data: {
        ...dto,
        config: dto.config && this.parseConfig(current.type, dto.config),
      },
    });
    return PromotionResponseDto.from(this.toModel(row));
  }

  async remove(id: number): Promise<void> {
    await this.prisma.promotion.delete({ where: { id } });
  }

  /** The running promotion that gives the most points, if there is one. */
  async best(
    tx: Prisma.TransactionClient,
    type: 'top_up_bonus' | 'order_deduction',
    amount: Prisma.Decimal,
    basePoints: number,
  ) {
    const rows = await tx.promotion.findMany({
      where: this.running(type),
      orderBy: { id: 'asc' },
    });

    let best: { promotion: PromotionModel; points: number } | null = null;
    for (const row of rows) {
      const promotion = this.toModel(row);
      const points = promotionPoints(
        promotion.config as TopUpBonusConfigDto,
        amount,
        basePoints,
      );
      if (points > (best?.points ?? 0)) best = { promotion, points };
    }
    return best;
  }

  /** A running special point promotion, with its checked config. */
  async findGrant(id: number) {
    const row = await this.prisma.promotion.findFirst({
      where: { id, ...this.running('special_point_grant') },
    });
    if (!row) {
      throw new BadRequestException(
        'No running special point promotion with this id',
      );
    }
    return {
      name: row.name,
      config: row.config as unknown as SpecialPointGrantConfigDto,
    };
  }

  private running(type: PromotionType) {
    const now = new Date();
    return {
      type,
      isActive: true,
      startDate: { lte: now },
      OR: [{ endDate: null }, { endDate: { gt: now } }],
    } satisfies Prisma.PromotionWhereInput;
  }

  private parseConfig(
    type: PromotionType,
    config: Record<string, unknown>,
  ): Prisma.InputJsonObject {
    const parsed = plainToInstance(CONFIG_DTOS[type], config);
    const errors = validateSync(parsed, {
      whitelist: true,
      forbidNonWhitelisted: true,
    });
    if (errors.length > 0) {
      throw new BadRequestException(
        errors.flatMap((error) =>
          Object.values(error.constraints ?? {}).map(
            (text) => `config.${text}`,
          ),
        ),
      );
    }
    return { ...parsed };
  }

  private assertPeriod(
    promotion: Pick<PromotionModel, 'startDate' | 'endDate'>,
  ) {
    if (promotion.endDate && promotion.endDate <= promotion.startDate) {
      throw new BadRequestException('endDate must be after startDate');
    }
  }

  private toModel(
    row: Omit<PromotionModel, 'config'> & { config: Prisma.JsonValue },
  ): PromotionModel {
    return new PromotionModel({
      ...row,
      config: row.config as Prisma.InputJsonValue,
    });
  }
}
