import type { Prisma } from '@prisma/client';

/** A row of the `order_drinks` table. */
export class OrderDrinkModel {
  id: bigint;
  orderId: bigint;
  drinkId: number;
  quantity: number;
  unitPrice: Prisma.Decimal;
  totalPrice: Prisma.Decimal;

  constructor(
    data: Partial<OrderDrinkModel> &
      Pick<
        OrderDrinkModel,
        'orderId' | 'drinkId' | 'quantity' | 'unitPrice' | 'totalPrice'
      >,
  ) {
    Object.assign(this, data);
  }
}
