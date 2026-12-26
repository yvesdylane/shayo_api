import type { Prisma } from '@prisma/client';
import type { TransactionQueryDto } from '../dto/transactionQueryDto';
import type { TransactionStatus } from '../dto/transactionResponseDto';

export const PENDING_TRANSACTION = {
  isVerified: false,
  rejectedAt: null,
} satisfies Prisma.TransactionWhereInput;

const STATUS: Record<TransactionStatus, Prisma.TransactionWhereInput> = {
  pending: PENDING_TRANSACTION,
  verified: { isVerified: true },
  rejected: { rejectedAt: { not: null } },
};

export function transactionFilter(
  query: TransactionQueryDto,
): Prisma.TransactionWhereInput {
  return {
    ...(query.status && STATUS[query.status]),
    type: query.type,
    provider: query.provider,
    createdAt: { gte: query.from, lte: query.to },
  };
}
