import { Injectable, NotFoundException } from '@nestjs/common';
import { BranchDrinkResponseDto } from '../dto/branchDrinkResponseDto';
import { OverrideBranchDrinkDto } from '../dto/overrideBranchDrinkDto';
import { UpdateBranchMenuItemDto } from '../dto/updateBranchMenuItemDto';
import { PrismaService } from './prismaService';

const DETAILS = { restaurantDrink: { include: { drink: true } } };

/** Lets a branch change the price or availability of a restaurant drink. */
@Injectable()
export class BranchDrinkService {
  constructor(private readonly prisma: PrismaService) {}

  async override(
    branchId: number,
    { restaurantDrinkId, ...dto }: OverrideBranchDrinkDto,
  ): Promise<BranchDrinkResponseDto> {
    const item = await this.prisma.branchDrink.findUnique({
      where: { branchId_restaurantDrinkId: { branchId, restaurantDrinkId } },
    });
    if (!item) throw new NotFoundException('Drink not found');
    return this.update(branchId, item.id, dto);
  }

  async update(
    branchId: number,
    id: number,
    dto: UpdateBranchMenuItemDto,
  ): Promise<BranchDrinkResponseDto> {
    const row = await this.prisma.branchDrink.update({
      where: { id, branchId },
      data: dto,
      include: DETAILS,
    });
    return BranchDrinkResponseDto.from(row);
  }

  /** The row stays, because orders and reviews point to it. */
  async reset(branchId: number, id: number): Promise<void> {
    await this.prisma.branchDrink.update({
      where: { id, branchId },
      data: { price: null, isAvailable: true },
    });
  }
}
