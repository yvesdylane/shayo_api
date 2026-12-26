import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';

const average = (value: Prisma.Decimal | null) => value?.toNumber() ?? 0;

/**
 * Keeps the stored ratings equal to the average of the reviews. The rows are
 * locked first, so two reviews sent together are both counted.
 */
@Injectable()
export class RatingService {
  async refreshDish(tx: Prisma.TransactionClient, branchDishId: number) {
    const { restaurantDishId } = await tx.branchDish.findUniqueOrThrow({
      where: { id: branchDishId },
    });
    await tx.$queryRaw`SELECT id FROM restaurant_dishes WHERE id = ${restaurantDishId} FOR UPDATE`;

    const branch = await tx.dishReview.aggregate({
      where: { dishId: branchDishId },
      _avg: { overallRating: true },
    });
    await tx.branchDish.update({
      where: { id: branchDishId },
      data: { rating: average(branch._avg.overallRating) },
    });
    const restaurant = await tx.dishReview.aggregate({
      where: { dish: { restaurantDishId } },
      _avg: { overallRating: true },
    });
    await tx.restaurantDish.update({
      where: { id: restaurantDishId },
      data: { rating: average(restaurant._avg.overallRating) },
    });
  }

  async refreshDrink(tx: Prisma.TransactionClient, branchDrinkId: number) {
    const { restaurantDrinkId } = await tx.branchDrink.findUniqueOrThrow({
      where: { id: branchDrinkId },
    });
    await tx.$queryRaw`SELECT id FROM restaurant_drinks WHERE id = ${restaurantDrinkId} FOR UPDATE`;

    const branch = await tx.drinkReview.aggregate({
      where: { drinkId: branchDrinkId },
      _avg: { overallRating: true },
    });
    await tx.branchDrink.update({
      where: { id: branchDrinkId },
      data: { rating: average(branch._avg.overallRating) },
    });
    const restaurant = await tx.drinkReview.aggregate({
      where: { drink: { restaurantDrinkId } },
      _avg: { overallRating: true },
    });
    await tx.restaurantDrink.update({
      where: { id: restaurantDrinkId },
      data: { rating: average(restaurant._avg.overallRating) },
    });
  }

  async refreshBranch(tx: Prisma.TransactionClient, branchId: number) {
    const { restaurantId } = await tx.restaurantBranch.findUniqueOrThrow({
      where: { id: branchId },
    });
    await tx.$queryRaw`SELECT id FROM restaurants WHERE id = ${restaurantId} FOR UPDATE`;

    const branch = await tx.branchReview.aggregate({
      where: { branchId },
      _avg: { overallRating: true },
    });
    await tx.restaurantBranch.update({
      where: { id: branchId },
      data: { rating: average(branch._avg.overallRating) },
    });
    const restaurant = await tx.branchReview.aggregate({
      where: { branch: { restaurantId } },
      _avg: { overallRating: true },
    });
    await tx.restaurant.update({
      where: { id: restaurantId },
      data: { rating: average(restaurant._avg.overallRating) },
    });
  }
}
