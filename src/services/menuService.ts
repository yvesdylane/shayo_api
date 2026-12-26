import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { BranchDishResponseDto } from '../dto/branchDishResponseDto';
import { BranchDrinkResponseDto } from '../dto/branchDrinkResponseDto';
import { PaginatedDto } from '../dto/paginatedDto';
import { PaginationQueryDto } from '../dto/paginationQueryDto';
import { BranchDishModel } from '../models/branchDishModel';
import { BranchDrinkModel } from '../models/branchDrinkModel';
import { PrismaService } from './prismaService';

/**
 * Every branch has one row for each dish and drink of its restaurant. A row
 * without a price follows the restaurant. Orders and reviews point to it.
 */
@Injectable()
export class MenuService {
  constructor(private readonly prisma: PrismaService) {}

  /** The page and limit apply to the dishes and to the drinks separately. */
  async getMenu(branchId: number, query: PaginationQueryDto) {
    const where = { branchId };
    const page = { skip: query.skip, take: query.limit };
    const [dishes, dishCount, drinks, drinkCount] =
      await this.prisma.$transaction([
        this.prisma.branchDish.findMany({
          where,
          include: { restaurantDish: { include: { dish: true } } },
          orderBy: [
            { restaurantDish: { dish: { name: 'asc' } } },
            { id: 'asc' },
          ],
          ...page,
        }),
        this.prisma.branchDish.count({ where }),
        this.prisma.branchDrink.findMany({
          where,
          include: { restaurantDrink: { include: { drink: true } } },
          orderBy: [
            { restaurantDrink: { drink: { name: 'asc' } } },
            { id: 'asc' },
          ],
          ...page,
        }),
        this.prisma.branchDrink.count({ where }),
      ]);
    return {
      dishes: new PaginatedDto(
        dishes.map((row) => BranchDishResponseDto.from(row)),
        dishCount,
        query,
      ),
      drinks: new PaginatedDto(
        drinks.map((row) => BranchDrinkResponseDto.from(row)),
        drinkCount,
        query,
      ),
    };
  }

  async getPublicMenu(branchId: number, query: PaginationQueryDto) {
    const branch = await this.prisma.restaurantBranch.findFirst({
      where: { id: branchId, restaurant: { isVerified: true } },
    });
    if (!branch) throw new NotFoundException('Branch not found');
    return this.getMenu(branchId, query);
  }

  /**
   * Adds the rows that are missing between the branches and the menu of a
   * restaurant. The lock keeps a new branch and a new dish, created at the
   * same time, from missing each other.
   */
  async sync(tx: Prisma.TransactionClient, restaurantId: number) {
    await this.lockRestaurant(tx, restaurantId);
    const branches = await tx.restaurantBranch.findMany({
      where: { restaurantId },
      select: { id: true },
    });
    const dishes = await tx.restaurantDish.findMany({
      where: { restaurantId },
      select: { id: true },
    });
    const drinks = await tx.restaurantDrink.findMany({
      where: { restaurantId },
      select: { id: true },
    });

    await tx.branchDish.createMany({
      data: branches.flatMap((branch) =>
        dishes.map(
          (dish) =>
            new BranchDishModel({
              branchId: branch.id,
              restaurantDishId: dish.id,
            }),
        ),
      ),
      skipDuplicates: true,
    });
    await tx.branchDrink.createMany({
      data: branches.flatMap((branch) =>
        drinks.map(
          (drink) =>
            new BranchDrinkModel({
              branchId: branch.id,
              restaurantDrinkId: drink.id,
            }),
        ),
      ),
      skipDuplicates: true,
    });
  }

  async lockRestaurant(tx: Prisma.TransactionClient, restaurantId: number) {
    await tx.$queryRaw`SELECT id FROM restaurants WHERE id = ${restaurantId} FOR UPDATE`;
  }
}
