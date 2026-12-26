import type { FoodType } from '@prisma/client';
import type { DishModel } from '../models/dishModel';
import type { RestaurantDishModel } from '../models/restaurantDishModel';

/** A dish on the menu of a restaurant, with its catalogue details. */
export class RestaurantDishResponseDto {
  id: number;
  dishId: number;
  restaurantId: number;
  name: string;
  description: string | null;
  type: FoodType | null;
  origin: string | null;
  price: number;
  isAvailable: boolean;
  rating: number;

  static from(
    item: RestaurantDishModel & { dish: DishModel },
  ): RestaurantDishResponseDto {
    const dto = new RestaurantDishResponseDto();
    dto.id = item.id;
    dto.dishId = item.dishId;
    dto.restaurantId = item.restaurantId;
    dto.name = item.dish.name;
    dto.description = item.dish.description;
    dto.type = item.dish.type;
    dto.origin = item.dish.origin;
    dto.price = item.price.toNumber();
    dto.isAvailable = item.isAvailable;
    dto.rating = item.rating;
    return dto;
  }
}
