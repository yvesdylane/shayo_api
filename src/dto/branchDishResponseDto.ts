import type { FoodType } from '@prisma/client';
import type { BranchDishModel } from '../models/branchDishModel';
import type { DishModel } from '../models/dishModel';
import type { RestaurantDishModel } from '../models/restaurantDishModel';

/** A dish as sold by one branch, after the branch overrides are applied. */
export class BranchDishResponseDto {
  id: number;
  branchId: number;
  restaurantDishId: number;
  name: string;
  description: string | null;
  type: FoodType | null;
  origin: string | null;
  price: number;
  isAvailable: boolean;
  isPriceOverridden: boolean;
  rating: number;

  static from(
    item: BranchDishModel & {
      restaurantDish: RestaurantDishModel & { dish: DishModel };
    },
  ): BranchDishResponseDto {
    const { restaurantDish } = item;
    const { dish } = restaurantDish;
    const dto = new BranchDishResponseDto();
    dto.id = item.id;
    dto.branchId = item.branchId;
    dto.restaurantDishId = item.restaurantDishId;
    dto.name = dish.name;
    dto.description = dish.description;
    dto.type = dish.type;
    dto.origin = dish.origin;
    dto.price = (item.price ?? restaurantDish.price).toNumber();
    dto.isAvailable = item.isAvailable && restaurantDish.isAvailable;
    dto.isPriceOverridden = item.price !== null;
    dto.rating = item.rating;
    return dto;
  }
}
