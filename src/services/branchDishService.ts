import { Injectable, NotFoundException } from '@nestjs/common';
import { BranchDishResponseDto } from '../dto/branchDishResponseDto';
import { OverrideBranchDishDto } from '../dto/overrideBranchDishDto';
import { UpdateBranchMenuItemDto } from '../dto/updateBranchMenuItemDto';
import { PrismaService } from './prismaService';

const DETAILS = { restaurantDish: { include: { dish: true } } };

/** Lets a branch change the price or availability of a restaurant dish. */
@Injectable()
export class BranchDishService {
  constructor(private readonly prisma: PrismaService) {}

  async override(
    branchId: number,
    { restaurantDishId, ...dto }: OverrideBranchDishDto,
  ): Promise<BranchDishResponseDto> {
    const item = await this.prisma.branchDish.findUnique({
      where: { branchId_restaurantDishId: { branchId, restaurantDishId } },
    });
    if (!item) throw new NotFoundException('Dish not found');
    return this.update(branchId, item.id, dto);
  }

  async update(
    branchId: number,
    id: number,
    dto: UpdateBranchMenuItemDto,
  ): Promise<BranchDishResponseDto> {
    const row = await this.prisma.branchDish.update({
      where: { id, branchId },
      data: dto,
      include: DETAILS,
    });
    return BranchDishResponseDto.from(row);
  }

  /** The row stays, because orders and reviews point to it. */
  async reset(branchId: number, id: number): Promise<void> {
    await this.prisma.branchDish.update({
      where: { id, branchId },
      data: { price: null, isAvailable: true },
    });
  }
}
