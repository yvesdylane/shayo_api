import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { AddRestaurantDishDto } from '../dto/addRestaurantDishDto';
import { MenuQueryDto } from '../dto/menuQueryDto';
import { PaginatedDto } from '../dto/paginatedDto';
import { RestaurantDishResponseDto } from '../dto/restaurantDishResponseDto';
import { UpdateMenuItemDto } from '../dto/updateMenuItemDto';
import { DishModel } from '../models/dishModel';
import { RestaurantDishModel } from '../models/restaurantDishModel';
import { MenuService } from './menuService';
import { PrismaService } from './prismaService';

@Injectable()
export class RestaurantDishService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly menus: MenuService,
  ) {}

  async list(restaurantId: number, query: MenuQueryDto) {
    const where: Prisma.RestaurantDishWhereInput = {
      restaurantId,
      dish: query.search
        ? { name: { contains: query.search, mode: 'insensitive' } }
        : undefined,
    };
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.restaurantDish.findMany({
        where,
        include: { dish: true },
        orderBy: { id: 'asc' },
        skip: query.skip,
        take: query.limit,
      }),
      this.prisma.restaurantDish.count({ where }),
    ]);
    return new PaginatedDto(
      rows.map((row) => RestaurantDishResponseDto.from(row)),
      total,
      query,
    );
  }

  /** Puts a dish on the menu of the restaurant and of all its branches. */
  async add(
    restaurantId: number,
    dto: AddRestaurantDishDto,
  ): Promise<RestaurantDishResponseDto> {
    const row = await this.prisma.$transaction(async (tx) => {
      const dish = await this.findOrCreate(tx, dto);
      const existing = await tx.restaurantDish.findUnique({
        where: { dishId_restaurantId: { dishId: dish.id, restaurantId } },
      });
      if (existing) {
        throw new ConflictException('This dish is already on the menu');
      }
      const item = await tx.restaurantDish.create({
        data: new RestaurantDishModel({
          dishId: dish.id,
          restaurantId,
          price: new Prisma.Decimal(dto.price),
          isAvailable: dto.isAvailable,
        }),
        include: { dish: true },
      });
      await this.menus.sync(tx, restaurantId);
      return item;
    });
    return RestaurantDishResponseDto.from(row);
  }

  async update(
    restaurantId: number,
    id: number,
    dto: UpdateMenuItemDto,
  ): Promise<RestaurantDishResponseDto> {
    const row = await this.prisma.restaurantDish.update({
      where: { id, restaurantId },
      data: dto,
      include: { dish: true },
    });
    return RestaurantDishResponseDto.from(row);
  }

  async remove(restaurantId: number, id: number): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const item = await tx.restaurantDish.findFirst({
        where: { id, restaurantId },
      });
      if (!item) throw new NotFoundException('Dish not found');

      const branchDish = { restaurantDishId: id };
      const orders = await tx.orderDish.count({ where: { dish: branchDish } });
      if (orders > 0) {
        throw new ConflictException(
          'This dish has been ordered, mark it as unavailable instead',
        );
      }
      await tx.dishReview.deleteMany({ where: { dish: branchDish } });
      await tx.restaurantDish.delete({ where: { id } });
    });
  }

  /** The catalogue is shared, so the same dish is not stored twice. */
  private async findOrCreate(
    tx: Prisma.TransactionClient,
    dto: AddRestaurantDishDto,
  ): Promise<DishModel> {
    if (dto.dishId !== undefined) {
      const row = await tx.dish.findUnique({ where: { id: dto.dishId } });
      if (!row) throw new NotFoundException('Dish not found in the catalogue');
      return new DishModel(row);
    }

    const dish = new DishModel({
      name: dto.name!,
      description: dto.description,
      type: dto.type,
      origin: dto.origin,
    });
    const known = await tx.dish.findFirst({
      where: { ...dish, name: { equals: dish.name, mode: 'insensitive' } },
      orderBy: { id: 'asc' },
    });
    return new DishModel(known ?? (await tx.dish.create({ data: dish })));
  }
}
