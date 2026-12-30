import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { AddRestaurantDrinkDto } from '../dto/addRestaurantDrinkDto';
import { MenuQueryDto } from '../dto/menuQueryDto';
import { PaginatedDto } from '../dto/paginatedDto';
import { RestaurantDrinkResponseDto } from '../dto/restaurantDrinkResponseDto';
import { UpdateMenuItemDto } from '../dto/updateMenuItemDto';
import { DrinkModel } from '../models/drinkModel';
import { RestaurantDrinkModel } from '../models/restaurantDrinkModel';
import { MenuService } from './menuService';
import { PrismaService } from './prismaService';

@Injectable()
export class RestaurantDrinkService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly menus: MenuService,
  ) {}

  async list(restaurantId: number, query: MenuQueryDto) {
    const where: Prisma.RestaurantDrinkWhereInput = {
      restaurantId,
      drink: query.search
        ? { name: { contains: query.search, mode: 'insensitive' } }
        : undefined,
    };
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.restaurantDrink.findMany({
        where,
        include: { drink: true },
        orderBy: { id: 'asc' },
        skip: query.skip,
        take: query.limit,
      }),
      this.prisma.restaurantDrink.count({ where }),
    ]);
    return new PaginatedDto(
      rows.map((row) => RestaurantDrinkResponseDto.from(row)),
      total,
      query,
    );
  }

  /** Puts a drink on the menu of the restaurant and of all its branches. */
  async add(
    restaurantId: number,
    dto: AddRestaurantDrinkDto,
  ): Promise<RestaurantDrinkResponseDto> {
    const row = await this.prisma.$transaction(async (tx) => {
      const drink = await this.findOrCreate(tx, dto);
      const existing = await tx.restaurantDrink.findUnique({
        where: { drinkId_restaurantId: { drinkId: drink.id, restaurantId } },
      });
      if (existing) {
        throw new ConflictException('This drink is already on the menu');
      }
      const item = await tx.restaurantDrink.create({
        data: new RestaurantDrinkModel({
          drinkId: drink.id,
          restaurantId,
          price: new Prisma.Decimal(dto.price),
          isAvailable: dto.isAvailable,
        }),
        include: { drink: true },
      });
      await this.menus.sync(tx, restaurantId);
      return item;
    });
    return RestaurantDrinkResponseDto.from(row);
  }

  async update(
    restaurantId: number,
    id: number,
    dto: UpdateMenuItemDto,
  ): Promise<RestaurantDrinkResponseDto> {
    const row = await this.prisma.restaurantDrink.update({
      where: { id, restaurantId },
      data: dto,
      include: { drink: true },
    });
    return RestaurantDrinkResponseDto.from(row);
  }

  async remove(restaurantId: number, id: number): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const item = await tx.restaurantDrink.findFirst({
        where: { id, restaurantId },
      });
      if (!item) throw new NotFoundException('Drink not found');

      const branchDrink = { restaurantDrinkId: id };
      const orders = await tx.orderDrink.count({
        where: { drink: branchDrink },
      });
      if (orders > 0) {
        throw new ConflictException(
          'This drink has been ordered, mark it as unavailable instead',
        );
      }
      await tx.drinkReview.deleteMany({ where: { drink: branchDrink } });
      await tx.restaurantDrink.delete({ where: { id } });
    });
  }

  /** The catalogue is shared, so the same drink is not stored twice. */
  private async findOrCreate(
    tx: Prisma.TransactionClient,
    dto: AddRestaurantDrinkDto,
  ): Promise<DrinkModel> {
    if (dto.drinkId !== undefined) {
      const row = await tx.drink.findUnique({ where: { id: dto.drinkId } });
      if (!row) throw new NotFoundException('Drink not found in the catalogue');
      return new DrinkModel(row);
    }

    const drink = new DrinkModel({
      name: dto.name!,
      description: dto.description,
      type: dto.type,
      origin: dto.origin,
    });
    const known = await tx.drink.findFirst({
      where: { ...drink, name: { equals: drink.name, mode: 'insensitive' } },
      orderBy: { id: 'asc' },
    });
    return new DrinkModel(known ?? (await tx.drink.create({ data: drink })));
  }
}
