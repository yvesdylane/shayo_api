import type { Prisma } from '@prisma/client';

/** A row of the `payment` table. */
export class PaymentModel {
  userId: string;
  orderId: bigint;
  points: number | null;
  deduction: number | null;
  reason: string | null;
  specialPointUsage: Prisma.InputJsonValue;

  constructor(
    data: Partial<PaymentModel> & Pick<PaymentModel, 'userId' | 'orderId'>,
  ) {
    Object.assign(this, data);
  }
}
