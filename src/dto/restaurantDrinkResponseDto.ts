import type { DrinkType } from '@prisma/client';
import type { DrinkModel } from '../models/drinkModel';
import type { RestaurantDrinkModel } from '../models/restaurantDrinkModel';

/** A drink on the menu of a restaurant, with its catalogue details. */
export class RestaurantDrinkResponseDto {
  id: number;
  drinkId: number;
  restaurantId: number;
  name: string;
  description: string | null;
  type: DrinkType | null;
  origin: string | null;
  price: number;
  isAvailable: boolean;
  rating: number;

  static from(
    item: RestaurantDrinkModel & { drink: DrinkModel },
  ): RestaurantDrinkResponseDto {
    const dto = new RestaurantDrinkResponseDto();
    dto.id = item.id;
    dto.drinkId = item.drinkId;
    dto.restaurantId = item.restaurantId;
    dto.name = item.drink.name;
    dto.description = item.drink.description;
    dto.type = item.drink.type;
    dto.origin = item.drink.origin;
    dto.price = item.price.toNumber();
    dto.isAvailable = item.isAvailable;
    dto.rating = item.rating;
    return dto;
  }
}
