import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { AdminRestaurantQueryDto } from '../dto/adminRestaurantQueryDto';
import { AdminRestaurantResponseDto } from '../dto/adminRestaurantResponseDto';
import { CreateRestaurantDto } from '../dto/createRestaurantDto';
import { PaginatedDto } from '../dto/paginatedDto';
import { RestaurantBranchResponseDto } from '../dto/restaurantBranchResponseDto';
import { RestaurantResponseDto } from '../dto/restaurantResponseDto';
import { RestaurantUserResponseDto } from '../dto/restaurantUserResponseDto';
import { UpdateRestaurantDto } from '../dto/updateRestaurantDto';
import { RestaurantModel } from '../models/restaurantModel';
import { RestaurantUserModel } from '../models/restaurantUserModel';
import { StaffRank } from '../types/ranks';
import { BranchService } from './branchService';
import { MenuService } from './menuService';
import { PrismaService } from './prismaService';

@Injectable()
export class AdminRestaurantService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly branches: BranchService,
    private readonly menus: MenuService,
  ) {}

  async list(query: AdminRestaurantQueryDto) {
    const where: Prisma.RestaurantWhereInput = {
      isVerified: query.isVerified,
      name: query.search
        ? { contains: query.search, mode: 'insensitive' }
        : undefined,
    };
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.restaurant.findMany({
        where,
        include: {
          restaurantUsers: {
            where: { rank: StaffRank.RestaurantAdmin },
            include: { user: true },
            orderBy: { id: 'asc' },
            take: 1,
          },
          _count: { select: { branches: true } },
        },
        orderBy: { id: 'desc' },
        skip: query.skip,
        take: query.limit,
      }),
      this.prisma.restaurant.count({ where }),
    ]);
    return new PaginatedDto(
      rows.map((row) => AdminRestaurantResponseDto.from(row)),
      total,
      query,
    );
  }

  async get(id: number) {
    const row = await this.prisma.restaurant.findUnique({
      where: { id },
      include: {
        branches: { orderBy: { id: 'asc' } },
        restaurantUsers: {
          where: { rank: StaffRank.RestaurantAdmin },
          include: { user: true },
        },
      },
    });
    if (!row) throw new NotFoundException('Restaurant not found');
    return {
      ...RestaurantResponseDto.from(row),
      branches: row.branches.map((branch) =>
        RestaurantBranchResponseDto.from(branch),
      ),
      admins: row.restaurantUsers.map((staff) =>
        RestaurantUserResponseDto.from(staff),
      ),
    };
  }

  async create({
    ownerId,
    ...dto
  }: CreateRestaurantDto): Promise<RestaurantResponseDto> {
    const row = await this.prisma.$transaction(async (tx) => {
      const restaurant = await tx.restaurant.create({
        data: new RestaurantModel(dto),
      });
      if (ownerId) await this.addOwner(tx, restaurant.id, ownerId);
      return restaurant;
    });
    return RestaurantResponseDto.from(row);
  }

  async update(
    id: number,
    { ownerId, ...dto }: UpdateRestaurantDto,
  ): Promise<RestaurantResponseDto> {
    const row = await this.prisma.$transaction(async (tx) => {
      const restaurant = await tx.restaurant.update({
        where: { id },
        data: dto,
      });
      if (ownerId) await this.addOwner(tx, id, ownerId);
      return restaurant;
    });
    return RestaurantResponseDto.from(row);
  }

  async remove(id: number): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      await this.branches.clear(tx, { restaurantId: id });
      await tx.restaurant.delete({ where: { id } });
    });
  }

  private async addOwner(
    tx: Prisma.TransactionClient,
    restaurantId: number,
    userId: string,
  ) {
    const user = await tx.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('Owner account not found');
    if (!user.isVerified) {
      throw new ConflictException('The owner must verify their email first');
    }

    await this.menus.lockRestaurant(tx, restaurantId);
    const owner = new RestaurantUserModel({
      userId: user.id,
      restaurantId,
      rank: StaffRank.RestaurantAdmin,
    });
    const existing = await tx.restaurantUser.findFirst({ where: owner });
    if (!existing) await tx.restaurantUser.create({ data: owner });
  }
}
