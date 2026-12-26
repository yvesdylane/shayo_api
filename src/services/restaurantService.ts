import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PaginatedDto } from '../dto/paginatedDto';
import { PaginationQueryDto } from '../dto/paginationQueryDto';
import { RestaurantBranchResponseDto } from '../dto/restaurantBranchResponseDto';
import { RestaurantQueryDto } from '../dto/restaurantQueryDto';
import { RestaurantResponseDto } from '../dto/restaurantResponseDto';
import { PrismaService } from './prismaService';

/** What visitors can see: only restaurants that an admin has verified. */
@Injectable()
export class RestaurantService {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: RestaurantQueryDto) {
    const where: Prisma.RestaurantWhereInput = {
      isVerified: true,
      name: query.search
        ? { contains: query.search, mode: 'insensitive' }
        : undefined,
    };
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.restaurant.findMany({
        where,
        orderBy: [{ rating: 'desc' }, { id: 'asc' }],
        skip: query.skip,
        take: query.limit,
      }),
      this.prisma.restaurant.count({ where }),
    ]);
    return new PaginatedDto(
      rows.map((row) => RestaurantResponseDto.from(row)),
      total,
      query,
    );
  }

  async get(id: number): Promise<RestaurantResponseDto> {
    const row = await this.prisma.restaurant.findFirst({
      where: { id, isVerified: true },
    });
    if (!row) throw new NotFoundException('Restaurant not found');
    return RestaurantResponseDto.from(row);
  }

  async listBranches(id: number, query: PaginationQueryDto) {
    const restaurant = await this.get(id);
    const where = { restaurantId: restaurant.id };
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.restaurantBranch.findMany({
        where,
        orderBy: { id: 'asc' },
        skip: query.skip,
        take: query.limit,
      }),
      this.prisma.restaurantBranch.count({ where }),
    ]);
    return new PaginatedDto(
      rows.map((row) => RestaurantBranchResponseDto.from(row)),
      total,
      query,
    );
  }
}
