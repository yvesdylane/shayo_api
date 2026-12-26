import type {
  Prisma,
  TransactionProvider,
  TransactionType,
} from '@prisma/client';

/** A row of the `transactions` table. */
export class TransactionModel {
  id: bigint;
  userId: string;
  branchId: number | null;
  provider: TransactionProvider;
  amount: Prisma.Decimal;
  reason: string | null;
  type: TransactionType | null;
  trxId: string;
  phone: string | null;
  isVerified: boolean;
  verifiedAt: Date | null;
  rejectedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;

  constructor(
    data: Partial<TransactionModel> &
      Pick<TransactionModel, 'userId' | 'provider' | 'amount' | 'trxId'>,
  ) {
    Object.assign(this, data);
  }
}
