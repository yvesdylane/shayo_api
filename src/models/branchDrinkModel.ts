import type { Prisma } from '@prisma/client';

/** A row of the `branch_drinks` table. */
export class BranchDrinkModel {
  id: number;
  branchId: number;
  restaurantDrinkId: number;
  price: Prisma.Decimal | null;
  isAvailable: boolean;
  rating: number;
  createdAt: Date;
  updatedAt: Date;

  constructor(
    data: Partial<BranchDrinkModel> &
      Pick<BranchDrinkModel, 'branchId' | 'restaurantDrinkId'>,
  ) {
    Object.assign(this, data);
  }
}
