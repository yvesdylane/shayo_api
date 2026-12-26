import type { Prisma } from '@prisma/client';

/** A row of the `restaurant_drinks` table. */
export class RestaurantDrinkModel {
  id: number;
  drinkId: number;
  restaurantId: number;
  price: Prisma.Decimal;
  isAvailable: boolean;
  rating: number;
  createdAt: Date;
  updatedAt: Date;

  constructor(
    data: Partial<RestaurantDrinkModel> &
      Pick<RestaurantDrinkModel, 'drinkId' | 'restaurantId' | 'price'>,
  ) {
    Object.assign(this, data);
  }
}
