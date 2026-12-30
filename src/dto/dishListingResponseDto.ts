import type { BranchDishModel } from '../models/branchDishModel';
import type { DishModel } from '../models/dishModel';
import type { RestaurantBranchModel } from '../models/restaurantBranchModel';
import type { RestaurantDishModel } from '../models/restaurantDishModel';
import type { RestaurantModel } from '../models/restaurantModel';
import { BranchDishResponseDto } from './branchDishResponseDto';
import { RestaurantBranchResponseDto } from './restaurantBranchResponseDto';
import { RestaurantResponseDto } from './restaurantResponseDto';

/** A dish found in the whole platform, with the place that sells it. */
export class DishListingResponseDto {
  dish: BranchDishResponseDto;
  restaurant: RestaurantResponseDto;
  branch: RestaurantBranchResponseDto;

  static from(
    item: BranchDishModel & { branch: RestaurantBranchModel },
    restaurantDish: RestaurantDishModel & {
      dish: DishModel;
      restaurant: RestaurantModel;
    },
  ): DishListingResponseDto {
    const dto = new DishListingResponseDto();
    dto.dish = BranchDishResponseDto.from({ ...item, restaurantDish });
    dto.restaurant = RestaurantResponseDto.from(restaurantDish.restaurant);
    dto.branch = RestaurantBranchResponseDto.from(item.branch);
    return dto;
  }
}
