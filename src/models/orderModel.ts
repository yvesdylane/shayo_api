import type { OrderStatus, Prisma } from '@prisma/client';

/** A row of the `orders` table. */
export class OrderModel {
  id: bigint;
  userId: string | null;
  branchId: number | null;
  totalPrice: Prisma.Decimal;
  status: OrderStatus;
  isDelivery: boolean;
  deliveryAddress: string | null;
  specialInstructions: string | null;
  idempotencyKey: string | null;
  createdAt: Date;
  updatedAt: Date;

  constructor(data: Partial<OrderModel> & Pick<OrderModel, 'totalPrice'>) {
    Object.assign(this, data);
  }
}
