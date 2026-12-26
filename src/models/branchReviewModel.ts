import type { Prisma } from '@prisma/client';

/** A row of the `branch_review` table. */
export class BranchReviewModel {
  id: bigint;
  branchId: number;
  userId: string;
  message: string | null;
  quality: Prisma.Decimal | null;
  quantity: Prisma.Decimal | null;
  presentation: Prisma.Decimal | null;
  overallRating: Prisma.Decimal | null;
  createdAt: Date;
  updatedAt: Date;

  constructor(
    data: Partial<BranchReviewModel> &
      Pick<BranchReviewModel, 'branchId' | 'userId'>,
  ) {
    Object.assign(this, data);
  }
}
