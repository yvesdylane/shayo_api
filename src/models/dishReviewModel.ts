import type { Prisma } from '@prisma/client';

/** A row of the `dish_review` table. */
export class DishReviewModel {
  id: bigint;
  dishId: number;
  userId: string;
  message: string | null;
  quality: Prisma.Decimal | null;
  quantity: Prisma.Decimal | null;
  presentation: Prisma.Decimal | null;
  overallRating: Prisma.Decimal | null;
  createdAt: Date;
  updatedAt: Date;

  constructor(
    data: Partial<DishReviewModel> & Pick<DishReviewModel, 'dishId' | 'userId'>,
  ) {
    Object.assign(this, data);
  }
}
