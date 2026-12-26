import type { Prisma } from '@prisma/client';

/** A row of the `order_dish` table. */
export class OrderDishModel {
  id: bigint;
  orderId: bigint;
  dishId: number;
  quantity: number;
  unitPrice: Prisma.Decimal;
  totalPrice: Prisma.Decimal;

  constructor(
    data: Partial<OrderDishModel> &
      Pick<
        OrderDishModel,
        'orderId' | 'dishId' | 'quantity' | 'unitPrice' | 'totalPrice'
      >,
  ) {
    Object.assign(this, data);
  }
}
