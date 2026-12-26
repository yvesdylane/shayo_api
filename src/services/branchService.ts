import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { CreateBranchDto } from '../dto/createBranchDto';
import { PaginatedDto } from '../dto/paginatedDto';
import { PaginationQueryDto } from '../dto/paginationQueryDto';
import { RestaurantBranchResponseDto } from '../dto/restaurantBranchResponseDto';
import { UpdateBranchDto } from '../dto/updateBranchDto';
import { BranchWalletModel } from '../models/branchWalletModel';
import { RestaurantBranchModel } from '../models/restaurantBranchModel';
import { MenuService } from './menuService';
import { PrismaService } from './prismaService';

@Injectable()
export class BranchService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly menus: MenuService,
  ) {}

  async list(restaurantId: number, query: PaginationQueryDto) {
    const where = { restaurantId };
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

  /** A new branch starts with a wallet and the menu of the restaurant. */
  async create(
    restaurantId: number,
    dto: CreateBranchDto,
  ): Promise<RestaurantBranchResponseDto> {
    const row = await this.prisma.$transaction(async (tx) => {
      const branch = await tx.restaurantBranch.create({
        data: new RestaurantBranchModel({ ...dto, restaurantId }),
      });
      await tx.branchWallet.create({
        data: new BranchWalletModel({ branchId: branch.id, restaurantId }),
      });
      await this.menus.sync(tx, restaurantId);
      return branch;
    });
    return RestaurantBranchResponseDto.from(row);
  }

  async update(
    restaurantId: number,
    id: number,
    dto: UpdateBranchDto,
  ): Promise<RestaurantBranchResponseDto> {
    const row = await this.prisma.restaurantBranch.update({
      where: { id, restaurantId },
      data: dto,
    });
    return RestaurantBranchResponseDto.from(row);
  }

  async remove(restaurantId: number, id: number): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const branch = await tx.restaurantBranch.findFirst({
        where: { id, restaurantId },
      });
      if (!branch) throw new NotFoundException('Branch not found');
      await this.clear(tx, { id });
      await tx.restaurantBranch.delete({ where: { id } });
    });
  }

  /**
   * Removes what hangs on branches that are about to be deleted. Branches that
   * have sold something stay, because their orders and money must stay too.
   */
  async clear(
    tx: Prisma.TransactionClient,
    branch: Prisma.RestaurantBranchWhereInput,
  ) {
    const orders = await tx.order.count({ where: { branch } });
    const transactions = await tx.transaction.count({ where: { branch } });
    if (orders + transactions > 0) {
      throw new ConflictException(
        'This cannot be deleted, because it has orders or transactions',
      );
    }
    await tx.dishReview.deleteMany({ where: { dish: { branch } } });
    await tx.drinkReview.deleteMany({ where: { drink: { branch } } });
    await tx.branchReview.deleteMany({ where: { branch } });
    await tx.branchNotification.deleteMany({ where: { branch } });
  }
}
