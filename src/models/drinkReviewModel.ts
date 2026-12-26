import type { Prisma } from '@prisma/client';

/** A row of the `drink_review` table. */
export class DrinkReviewModel {
  id: bigint;
  drinkId: number;
  userId: string;
  message: string | null;
  quality: Prisma.Decimal | null;
  quantity: Prisma.Decimal | null;
  presentation: Prisma.Decimal | null;
  overallRating: Prisma.Decimal | null;
  createdAt: Date;
  updatedAt: Date;

  constructor(
    data: Partial<DrinkReviewModel> &
      Pick<DrinkReviewModel, 'drinkId' | 'userId'>,
  ) {
    Object.assign(this, data);
  }
}
