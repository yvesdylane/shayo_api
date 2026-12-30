import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { DishListingQueryDto } from '../dto/dishListingQueryDto';
import { DishListingResponseDto } from '../dto/dishListingResponseDto';
import { PaginatedDto } from '../dto/paginatedDto';
import { PrismaService } from './prismaService';

/** The dishes that can be ordered now, across every verified restaurant. */
@Injectable()
export class DishListingService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * A dish sold by several branches of a restaurant appears once, with the
   * best rated branch that has it.
   */
  async list(query: DishListingQueryDto) {
    const where: Prisma.RestaurantDishWhereInput = {
      isAvailable: true,
      restaurant: { isVerified: true },
      dish: {
        type: query.type,
        name: query.search
          ? { contains: query.search, mode: 'insensitive' }
          : undefined,
      },
      branchDishes: { some: { isAvailable: true } },
    };
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.restaurantDish.findMany({
        where,
        include: {
          dish: true,
          restaurant: true,
          branchDishes: {
            where: { isAvailable: true },
            include: { branch: true },
            orderBy: [{ rating: 'desc' }, { id: 'asc' }],
            take: 1,
          },
        },
        orderBy: [{ rating: 'desc' }, { id: 'asc' }],
        skip: query.skip,
        take: query.limit,
      }),
      this.prisma.restaurantDish.count({ where }),
    ]);
    return new PaginatedDto(
      rows.flatMap(({ branchDishes, ...row }) =>
        branchDishes.map((item) => DishListingResponseDto.from(item, row)),
      ),
      total,
      query,
    );
  }
}
