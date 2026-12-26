import type { TransactionProvider, TransactionType } from '@prisma/client';
import type { TransactionModel } from '../models/transactionModel';

export type TransactionStatus = 'pending' | 'verified' | 'rejected';

export class TransactionResponseDto {
  id: string;
  userId: string;
  branchId: number | null;
  provider: TransactionProvider;
  amount: number;
  reason: string | null;
  type: TransactionType | null;
  trxId: string;
  phone: string | null;
  status: TransactionStatus;
  verifiedAt: Date | null;
  rejectedAt: Date | null;
  createdAt: Date;

  static from(transaction: TransactionModel): TransactionResponseDto {
    const dto = new TransactionResponseDto();
    dto.id = transaction.id.toString();
    dto.userId = transaction.userId;
    dto.branchId = transaction.branchId;
    dto.provider = transaction.provider;
    dto.amount = transaction.amount.toNumber();
    dto.reason = transaction.reason;
    dto.type = transaction.type;
    dto.trxId = transaction.trxId;
    dto.phone = transaction.phone;
    dto.status = transaction.isVerified
      ? 'verified'
      : transaction.rejectedAt
        ? 'rejected'
        : 'pending';
    dto.verifiedAt = transaction.verifiedAt;
    dto.rejectedAt = transaction.rejectedAt;
    dto.createdAt = transaction.createdAt;
    return dto;
  }
}
