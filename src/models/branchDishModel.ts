import type { Prisma } from '@prisma/client';

/** A row of the `branch_dishes` table. */
export class BranchDishModel {
  id: number;
  branchId: number;
  restaurantDishId: number;
  price: Prisma.Decimal | null;
  isAvailable: boolean;
  rating: number;
  createdAt: Date;
  updatedAt: Date;

  constructor(
    data: Partial<BranchDishModel> &
      Pick<BranchDishModel, 'branchId' | 'restaurantDishId'>,
  ) {
    Object.assign(this, data);
  }
}
