import type { DrinkType } from '@prisma/client';
import type { BranchDrinkModel } from '../models/branchDrinkModel';
import type { DrinkModel } from '../models/drinkModel';
import type { RestaurantDrinkModel } from '../models/restaurantDrinkModel';

/** A drink as sold by one branch, after the branch overrides are applied. */
export class BranchDrinkResponseDto {
  id: number;
  branchId: number;
  restaurantDrinkId: number;
  name: string;
  description: string | null;
  type: DrinkType | null;
  origin: string | null;
  price: number;
  isAvailable: boolean;
  isPriceOverridden: boolean;
  rating: number;

  static from(
    item: BranchDrinkModel & {
      restaurantDrink: RestaurantDrinkModel & { drink: DrinkModel };
    },
  ): BranchDrinkResponseDto {
    const { restaurantDrink } = item;
    const { drink } = restaurantDrink;
    const dto = new BranchDrinkResponseDto();
    dto.id = item.id;
    dto.branchId = item.branchId;
    dto.restaurantDrinkId = item.restaurantDrinkId;
    dto.name = drink.name;
    dto.description = drink.description;
    dto.type = drink.type;
    dto.origin = drink.origin;
    dto.price = (item.price ?? restaurantDrink.price).toNumber();
    dto.isAvailable = item.isAvailable && restaurantDrink.isAvailable;
    dto.isPriceOverridden = item.price !== null;
    dto.rating = item.rating;
    return dto;
  }
}
