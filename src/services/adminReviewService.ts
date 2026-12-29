import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { AdminReviewQueryDto } from '../dto/adminReviewQueryDto';
import { AdminReviewResponseDto } from '../dto/adminReviewResponseDto';
import { PaginatedDto } from '../dto/paginatedDto';
import type { ReviewType } from '../dto/reviewQueryDto';
import { PrismaService } from './prismaService';
import { RatingService } from './ratingService';

const BRANCH = { include: { restaurant: true } } as const;

/** Reads the reviews of the whole platform and removes the unwanted ones. */
@Injectable()
export class AdminReviewService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ratings: RatingService,
  ) {}

  list(query: AdminReviewQueryDto) {
    switch (query.type) {
      case 'dish':
        return this.listDishReviews(query);
      case 'drink':
        return this.listDrinkReviews(query);
      case 'branch':
        return this.listBranchReviews(query);
    }
  }

  /** Deletes a review and works out the ratings again. */
  async remove(type: ReviewType, id: bigint): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      switch (type) {
        case 'dish': {
          const review = await tx.dishReview.findUnique({ where: { id } });
          if (!review) throw new NotFoundException('Review not found');
          await tx.dishReview.delete({ where: { id } });
          return this.ratings.refreshDish(tx, review.dishId);
        }
        case 'drink': {
          const review = await tx.drinkReview.findUnique({ where: { id } });
          if (!review) throw new NotFoundException('Review not found');
          await tx.drinkReview.delete({ where: { id } });
          return this.ratings.refreshDrink(tx, review.drinkId);
        }
        case 'branch': {
          const review = await tx.branchReview.findUnique({ where: { id } });
          if (!review) throw new NotFoundException('Review not found');
          await tx.branchReview.delete({ where: { id } });
          return this.ratings.refreshBranch(tx, review.branchId);
        }
      }
    });
  }

  private async listDishReviews(query: AdminReviewQueryDto) {
    const where: Prisma.DishReviewWhereInput = {
      ...this.common(query),
      dish: query.restaurantId
        ? { branch: { restaurantId: query.restaurantId } }
        : undefined,
    };
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.dishReview.findMany({
        where,
        include: {
          user: true,
          dish: {
            include: {
              branch: BRANCH,
              restaurantDish: { include: { dish: true } },
            },
          },
        },
        orderBy: { id: 'desc' },
        skip: query.skip,
        take: query.limit,
      }),
      this.prisma.dishReview.count({ where }),
    ]);
    return new PaginatedDto(
      rows.map((row) =>
        AdminReviewResponseDto.from(row, {
          type: 'dish',
          itemName: row.dish.restaurantDish.dish.name,
          branch: row.dish.branch,
        }),
      ),
      total,
      query,
    );
  }

  private async listDrinkReviews(query: AdminReviewQueryDto) {
    const where: Prisma.DrinkReviewWhereInput = {
      ...this.common(query),
      drink: query.restaurantId
        ? { branch: { restaurantId: query.restaurantId } }
        : undefined,
    };
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.drinkReview.findMany({
        where,
        include: {
          user: true,
          drink: {
            include: {
              branch: BRANCH,
              restaurantDrink: { include: { drink: true } },
            },
          },
        },
        orderBy: { id: 'desc' },
        skip: query.skip,
        take: query.limit,
      }),
      this.prisma.drinkReview.count({ where }),
    ]);
    return new PaginatedDto(
      rows.map((row) =>
        AdminReviewResponseDto.from(row, {
          type: 'drink',
          itemName: row.drink.restaurantDrink.drink.name,
          branch: row.drink.branch,
        }),
      ),
      total,
      query,
    );
  }

  private async listBranchReviews(query: AdminReviewQueryDto) {
    const where: Prisma.BranchReviewWhereInput = {
      ...this.common(query),
      branch: query.restaurantId
        ? { restaurantId: query.restaurantId }
        : undefined,
    };
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.branchReview.findMany({
        where,
        include: { user: true, branch: BRANCH },
        orderBy: { id: 'desc' },
        skip: query.skip,
        take: query.limit,
      }),
      this.prisma.branchReview.count({ where }),
    ]);
    return new PaginatedDto(
      rows.map((row) =>
        AdminReviewResponseDto.from(row, {
          type: 'branch',
          itemName: null,
          branch: row.branch,
        }),
      ),
      total,
      query,
    );
  }

  /** The filters that every kind of review has. */
  private common(query: AdminReviewQueryDto) {
    return {
      overallRating:
        query.ratedBelow === undefined ? undefined : { lt: query.ratedBelow },
      message: query.search
        ? { contains: query.search, mode: 'insensitive' as const }
        : undefined,
    };
  }
}
