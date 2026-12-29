import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { CatalogueDishResponseDto } from '../dto/catalogueDishResponseDto';
import { CreateDishDto } from '../dto/createDishDto';
import { DishQueryDto } from '../dto/dishQueryDto';
import { PaginatedDto } from '../dto/paginatedDto';
import { UpdateDishDto } from '../dto/updateDishDto';
import { DishModel } from '../models/dishModel';
import { PrismaService } from './prismaService';

const USED_BY = {
  _count: { select: { restaurantDishes: true } },
} satisfies Prisma.DishInclude;

/** The dishes that every restaurant can put on its menu. */
@Injectable()
export class CatalogueDishService {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: DishQueryDto) {
    const where: Prisma.DishWhereInput = {
      type: query.type,
      name: query.search
        ? { contains: query.search, mode: 'insensitive' }
        : undefined,
    };
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.dish.findMany({
        where,
        include: USED_BY,
        orderBy: [{ name: 'asc' }, { id: 'asc' }],
        skip: query.skip,
        take: query.limit,
      }),
      this.prisma.dish.count({ where }),
    ]);
    return new PaginatedDto(
      rows.map((row) => CatalogueDishResponseDto.from(row)),
      total,
      query,
    );
  }

  async create(dto: CreateDishDto): Promise<CatalogueDishResponseDto> {
    await this.assertNewName(dto.name);
    const row = await this.prisma.dish.create({
      data: new DishModel(dto),
      include: USED_BY,
    });
    return CatalogueDishResponseDto.from(row);
  }

  /** The change shows in every restaurant that uses the dish. */
  async update(
    id: number,
    dto: UpdateDishDto,
  ): Promise<CatalogueDishResponseDto> {
    if (dto.name !== undefined) await this.assertNewName(dto.name, id);
    const row = await this.prisma.dish.update({
      where: { id },
      data: dto,
      include: USED_BY,
    });
    return CatalogueDishResponseDto.from(row);
  }

  /** Deleting a dish would also take it off the menus, so it must be unused. */
  async remove(id: number): Promise<void> {
    const { count } = await this.prisma.dish.deleteMany({
      where: { id, restaurantDishes: { none: {} } },
    });
    if (count > 0) return;

    const dish = await this.prisma.dish.findUnique({ where: { id } });
    if (!dish) throw new NotFoundException('Dish not found');
    throw new ConflictException('This dish is on the menu of a restaurant');
  }

  private async assertNewName(name: string, id?: number): Promise<void> {
    const known = await this.prisma.dish.findFirst({
      where: { name: { equals: name, mode: 'insensitive' }, NOT: { id } },
    });
    if (known) {
      throw new ConflictException('This name is already in the catalogue');
    }
  }
}
