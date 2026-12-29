import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { CatalogueDrinkResponseDto } from '../dto/catalogueDrinkResponseDto';
import { CreateDrinkDto } from '../dto/createDrinkDto';
import { DrinkQueryDto } from '../dto/drinkQueryDto';
import { PaginatedDto } from '../dto/paginatedDto';
import { UpdateDrinkDto } from '../dto/updateDrinkDto';
import { DrinkModel } from '../models/drinkModel';
import { PrismaService } from './prismaService';

const USED_BY = {
  _count: { select: { restaurantDrinks: true } },
} satisfies Prisma.DrinkInclude;

/** The drinks that every restaurant can put on its menu. */
@Injectable()
export class CatalogueDrinkService {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: DrinkQueryDto) {
    const where: Prisma.DrinkWhereInput = {
      type: query.type,
      name: query.search
        ? { contains: query.search, mode: 'insensitive' }
        : undefined,
    };
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.drink.findMany({
        where,
        include: USED_BY,
        orderBy: [{ name: 'asc' }, { id: 'asc' }],
        skip: query.skip,
        take: query.limit,
      }),
      this.prisma.drink.count({ where }),
    ]);
    return new PaginatedDto(
      rows.map((row) => CatalogueDrinkResponseDto.from(row)),
      total,
      query,
    );
  }

  async create(dto: CreateDrinkDto): Promise<CatalogueDrinkResponseDto> {
    await this.assertNewName(dto.name);
    const row = await this.prisma.drink.create({
      data: new DrinkModel(dto),
      include: USED_BY,
    });
    return CatalogueDrinkResponseDto.from(row);
  }

  /** The change shows in every restaurant that uses the drink. */
  async update(
    id: number,
    dto: UpdateDrinkDto,
  ): Promise<CatalogueDrinkResponseDto> {
    if (dto.name !== undefined) await this.assertNewName(dto.name, id);
    const row = await this.prisma.drink.update({
      where: { id },
      data: dto,
      include: USED_BY,
    });
    return CatalogueDrinkResponseDto.from(row);
  }

  /** Deleting a drink would also take it off the menus, so it must be unused. */
  async remove(id: number): Promise<void> {
    const { count } = await this.prisma.drink.deleteMany({
      where: { id, restaurantDrinks: { none: {} } },
    });
    if (count > 0) return;

    const drink = await this.prisma.drink.findUnique({ where: { id } });
    if (!drink) throw new NotFoundException('Drink not found');
    throw new ConflictException('This drink is on the menu of a restaurant');
  }

  private async assertNewName(name: string, id?: number): Promise<void> {
    const known = await this.prisma.drink.findFirst({
      where: { name: { equals: name, mode: 'insensitive' }, NOT: { id } },
    });
    if (known) {
      throw new ConflictException('This name is already in the catalogue');
    }
  }
}
