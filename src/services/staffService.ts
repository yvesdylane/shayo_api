import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { AddStaffDto } from '../dto/addStaffDto';
import { PaginatedDto } from '../dto/paginatedDto';
import { PaginationQueryDto } from '../dto/paginationQueryDto';
import { RestaurantUserResponseDto } from '../dto/restaurantUserResponseDto';
import { UpdateStaffDto } from '../dto/updateStaffDto';
import { RestaurantUserModel } from '../models/restaurantUserModel';
import { StaffRank } from '../types/ranks';
import { MenuService } from './menuService';
import { PrismaService } from './prismaService';

@Injectable()
export class StaffService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly menus: MenuService,
  ) {}

  async list(restaurantId: number, query: PaginationQueryDto) {
    const where = { restaurantId };
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.restaurantUser.findMany({
        where,
        include: { user: true },
        orderBy: { id: 'asc' },
        skip: query.skip,
        take: query.limit,
      }),
      this.prisma.restaurantUser.count({ where }),
    ]);
    return new PaginatedDto(
      rows.map((row) => RestaurantUserResponseDto.from(row)),
      total,
      query,
    );
  }

  async add(
    restaurantId: number,
    dto: AddStaffDto,
  ): Promise<RestaurantUserResponseDto> {
    const row = await this.prisma.$transaction(async (tx) => {
      await this.menus.lockRestaurant(tx, restaurantId);
      const user = await tx.user.findUnique({ where: { email: dto.email } });
      if (!user) throw new NotFoundException('No account has this email');

      // Anyone can register an address that is not theirs
      if (!user.isVerified) {
        throw new ConflictException(
          'This person must verify their email first',
        );
      }

      const staff = new RestaurantUserModel({
        userId: user.id,
        restaurantId,
        ...(await this.placement(tx, restaurantId, dto.rank, dto.branchId)),
      });
      await this.assertNew(tx, staff);
      return tx.restaurantUser.create({ data: staff, include: { user: true } });
    });
    return RestaurantUserResponseDto.from(row);
  }

  async update(
    restaurantId: number,
    id: number,
    dto: UpdateStaffDto,
  ): Promise<RestaurantUserResponseDto> {
    const row = await this.prisma.$transaction(async (tx) => {
      await this.menus.lockRestaurant(tx, restaurantId);
      const current = await this.find(tx, restaurantId, id);
      const staff = new RestaurantUserModel({
        ...current,
        ...(await this.placement(
          tx,
          restaurantId,
          dto.rank ?? (current.rank as StaffRank),
          dto.branchId ?? current.restaurantBranchId ?? undefined,
        )),
      });
      if (staff.rank !== current.rank) {
        await this.assertNotLastAdmin(tx, current);
      }
      await this.assertNew(tx, staff);
      return tx.restaurantUser.update({
        where: { id },
        data: {
          rank: staff.rank,
          restaurantBranchId: staff.restaurantBranchId,
        },
        include: { user: true },
      });
    });
    return RestaurantUserResponseDto.from(row);
  }

  async remove(restaurantId: number, id: number): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      await this.menus.lockRestaurant(tx, restaurantId);
      const staff = await this.find(tx, restaurantId, id);
      await this.assertNotLastAdmin(tx, staff);
      await tx.restaurantUser.delete({ where: { id } });
    });
  }

  private async find(
    tx: Prisma.TransactionClient,
    restaurantId: number,
    id: number,
  ): Promise<RestaurantUserModel> {
    const row = await tx.restaurantUser.findFirst({
      where: { id, restaurantId },
    });
    if (!row) throw new NotFoundException('Staff member not found');
    return new RestaurantUserModel(row);
  }

  /** A restaurant admin covers every branch, the others work in one. */
  private async placement(
    tx: Prisma.TransactionClient,
    restaurantId: number,
    rank: StaffRank,
    branchId: number | undefined,
  ) {
    if (rank === StaffRank.RestaurantAdmin) {
      return { rank, restaurantBranchId: null };
    }
    if (branchId === undefined) {
      throw new BadRequestException('branchId is required for this rank');
    }
    const branch = await tx.restaurantBranch.findFirst({
      where: { id: branchId, restaurantId },
    });
    if (!branch) throw new NotFoundException('Branch not found');
    return { rank, restaurantBranchId: branch.id };
  }

  /** The unique index does not cover rows without a branch. */
  private async assertNew(
    tx: Prisma.TransactionClient,
    staff: RestaurantUserModel,
  ) {
    const existing = await tx.restaurantUser.findFirst({
      where: {
        id: staff.id === undefined ? undefined : { not: staff.id },
        userId: staff.userId,
        restaurantId: staff.restaurantId,
        restaurantBranchId: staff.restaurantBranchId,
      },
    });
    if (existing) {
      throw new ConflictException('This person already has a role there');
    }
  }

  private async assertNotLastAdmin(
    tx: Prisma.TransactionClient,
    staff: RestaurantUserModel,
  ) {
    if (staff.rank !== StaffRank.RestaurantAdmin) return;
    const others = await tx.restaurantUser.count({
      where: {
        restaurantId: staff.restaurantId,
        rank: StaffRank.RestaurantAdmin,
        id: { not: staff.id },
      },
    });
    if (others === 0) {
      throw new ConflictException('A restaurant needs at least one admin');
    }
  }
}
