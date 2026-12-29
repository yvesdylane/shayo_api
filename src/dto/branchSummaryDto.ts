import type { RestaurantBranchModel } from '../models/restaurantBranchModel';
import type { RestaurantModel } from '../models/restaurantModel';

/** Enough to recognise a branch in a list. */
export class BranchSummaryDto {
  id: number;
  name: string;
  restaurantId: number;
  restaurantName: string;

  static from(
    branch: RestaurantBranchModel & { restaurant: RestaurantModel },
  ): BranchSummaryDto {
    const dto = new BranchSummaryDto();
    dto.id = branch.id;
    dto.name = branch.name;
    dto.restaurantId = branch.restaurantId;
    dto.restaurantName = branch.restaurant.name;
    return dto;
  }
}
