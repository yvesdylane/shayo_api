import type { Prisma } from '@prisma/client';

/** A row of the `restaurant_dishes` table. */
export class RestaurantDishModel {
  id: number;
  dishId: number;
  restaurantId: number;
  price: Prisma.Decimal;
  isAvailable: boolean;
  rating: number;
  createdAt: Date;
  updatedAt: Date;

  constructor(
    data: Partial<RestaurantDishModel> &
      Pick<RestaurantDishModel, 'dishId' | 'restaurantId' | 'price'>,
  ) {
    Object.assign(this, data);
  }
}
