import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { DishReviewResponseDto } from '../dto/dishReviewResponseDto';
import { DrinkReviewResponseDto } from '../dto/drinkReviewResponseDto';
import { BranchReviewResponseDto } from '../dto/branchReviewResponseDto';
import { CreateDishReviewDto } from '../dto/createDishReviewDto';
import { CreateDrinkReviewDto } from '../dto/createDrinkReviewDto';
import { CreateBranchReviewDto } from '../dto/createBranchReviewDto';
import { PaginatedDto } from '../dto/paginatedDto';
import { ReviewQueryDto } from '../dto/reviewQueryDto';
import { ReviewScoresDto } from '../dto/reviewScoresDto';
import { DishReviewModel } from '../models/dishReviewModel';
import { DrinkReviewModel } from '../models/drinkReviewModel';
import { BranchReviewModel } from '../models/branchReviewModel';
import { ORDER_STAGE_STATUSES } from '../utils/orderStages';
import { PrismaService } from './prismaService';
import { RatingService } from './ratingService';

const DISH_NAME = {
  dish: { include: { restaurantDish: { include: { dish: true } } } },
} as const;
const DRINK_NAME = {
  drink: { include: { restaurantDrink: { include: { drink: true } } } },
} as const;

/**
 * A user has one review per dish, drink or branch. Sending it again replaces
 * the earlier one. Reviews belong to the item itself, not to an order, but only
 * someone who received it in an order may write one.
 */
@Injectable()
export class ReviewService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ratings: RatingService,
  ) {}

  async reviewDish(
    userId: string,
    dto: CreateDishReviewDto,
  ): Promise<DishReviewResponseDto> {
    const dish = await this.prisma.branchDish.findFirst({
      where: { id: dto.dishId, branch: { restaurant: { isVerified: true } } },
    });
    if (!dish) throw new NotFoundException('Dish not found');
    await this.assertReceived(userId, {
      orderDishes: { some: { dishId: dto.dishId } },
    });

    const review = new DishReviewModel({
      userId,
      dishId: dto.dishId,
      ...this.scores(dto),
    });
    const row = await this.prisma.$transaction(async (tx) => {
      const saved = await tx.dishReview.upsert({
        where: { userId_dishId: { userId, dishId: review.dishId } },
        create: review,
        update: this.scores(dto),
        include: DISH_NAME,
      });
      await this.ratings.refreshDish(tx, review.dishId);
      return saved;
    });
    return DishReviewResponseDto.from(row);
  }

  async reviewDrink(
    userId: string,
    dto: CreateDrinkReviewDto,
  ): Promise<DrinkReviewResponseDto> {
    const drink = await this.prisma.branchDrink.findFirst({
      where: { id: dto.drinkId, branch: { restaurant: { isVerified: true } } },
    });
    if (!drink) throw new NotFoundException('Drink not found');
    await this.assertReceived(userId, {
      orderDrinks: { some: { drinkId: dto.drinkId } },
    });

    const review = new DrinkReviewModel({
      userId,
      drinkId: dto.drinkId,
      ...this.scores(dto),
    });
    const row = await this.prisma.$transaction(async (tx) => {
      const saved = await tx.drinkReview.upsert({
        where: { userId_drinkId: { userId, drinkId: review.drinkId } },
        create: review,
        update: this.scores(dto),
        include: DRINK_NAME,
      });
      await this.ratings.refreshDrink(tx, review.drinkId);
      return saved;
    });
    return DrinkReviewResponseDto.from(row);
  }

  async reviewBranch(
    userId: string,
    dto: CreateBranchReviewDto,
  ): Promise<BranchReviewResponseDto> {
    const branch = await this.prisma.restaurantBranch.findFirst({
      where: { id: dto.branchId, restaurant: { isVerified: true } },
    });
    if (!branch) throw new NotFoundException('Branch not found');
    await this.assertReceived(userId, { branchId: dto.branchId });

    const review = new BranchReviewModel({
      userId,
      branchId: dto.branchId,
      ...this.scores(dto),
    });
    const row = await this.prisma.$transaction(async (tx) => {
      const saved = await tx.branchReview.upsert({
        where: { userId_branchId: { userId, branchId: review.branchId } },
        create: review,
        update: this.scores(dto),
      });
      await this.ratings.refreshBranch(tx, review.branchId);
      return saved;
    });
    return BranchReviewResponseDto.from(row);
  }

  listForUser(userId: string, query: ReviewQueryDto) {
    switch (query.type) {
      case 'dish':
        return this.listDishReviews({ userId }, query);
      case 'drink':
        return this.listDrinkReviews({ userId }, query);
      case 'branch':
        return this.listBranchReviews({ userId }, query);
    }
  }

  listForBranch(branchId: number, query: ReviewQueryDto) {
    switch (query.type) {
      case 'dish':
        return this.listDishReviews({ dish: { branchId } }, query);
      case 'drink':
        return this.listDrinkReviews({ drink: { branchId } }, query);
      case 'branch':
        return this.listBranchReviews({ branchId }, query);
    }
  }

  private async listDishReviews(
    where: Prisma.DishReviewWhereInput,
    query: ReviewQueryDto,
  ) {
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.dishReview.findMany({
        where,
        include: DISH_NAME,
        orderBy: { id: 'desc' },
        skip: query.skip,
        take: query.limit,
      }),
      this.prisma.dishReview.count({ where }),
    ]);
    return new PaginatedDto(
      rows.map((row) => DishReviewResponseDto.from(row)),
      total,
      query,
    );
  }

  private async listDrinkReviews(
    where: Prisma.DrinkReviewWhereInput,
    query: ReviewQueryDto,
  ) {
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.drinkReview.findMany({
        where,
        include: DRINK_NAME,
        orderBy: { id: 'desc' },
        skip: query.skip,
        take: query.limit,
      }),
      this.prisma.drinkReview.count({ where }),
    ]);
    return new PaginatedDto(
      rows.map((row) => DrinkReviewResponseDto.from(row)),
      total,
      query,
    );
  }

  private async listBranchReviews(
    where: Prisma.BranchReviewWhereInput,
    query: ReviewQueryDto,
  ) {
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.branchReview.findMany({
        where,
        orderBy: { id: 'desc' },
        skip: query.skip,
        take: query.limit,
      }),
      this.prisma.branchReview.count({ where }),
    ]);
    return new PaginatedDto(
      rows.map((row) => BranchReviewResponseDto.from(row)),
      total,
      query,
    );
  }

  private async assertReceived(
    userId: string,
    what: Prisma.OrderWhereInput,
  ): Promise<void> {
    const order = await this.prisma.order.findFirst({
      where: {
        ...what,
        userId,
        status: { in: ORDER_STAGE_STATUSES.finished },
      },
      select: { id: true },
    });
    if (!order) {
      throw new ForbiddenException(
        'You can review this after you have ordered and received it',
      );
    }
  }

  private scores(dto: ReviewScoresDto) {
    const { quality, quantity, presentation } = dto;
    return {
      message: dto.message ?? null,
      quality: new Prisma.Decimal(quality),
      quantity: new Prisma.Decimal(quantity),
      presentation: new Prisma.Decimal(presentation),
      overallRating: new Prisma.Decimal(quality)
        .add(quantity)
        .add(presentation)
        .div(3)
        .toDecimalPlaces(2),
    };
  }
}
