import type { Prisma } from '@prisma/client';

/** A row of the `branch_wallets` table. */
export class BranchWalletModel {
  id: number;
  branchId: number;
  restaurantId: number;
  currentBalance: Prisma.Decimal;
  totalEarned: Prisma.Decimal;
  totalSpent: Prisma.Decimal;
  pendingBalance: Prisma.Decimal;
  createdAt: Date;
  updatedAt: Date;

  constructor(
    data: Partial<BranchWalletModel> &
      Pick<BranchWalletModel, 'branchId' | 'restaurantId'>,
  ) {
    Object.assign(this, data);
  }
}
