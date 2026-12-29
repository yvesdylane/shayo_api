import type { RestaurantBranchModel } from '../models/restaurantBranchModel';
import type { RestaurantModel } from '../models/restaurantModel';
import type { RestaurantUserModel } from '../models/restaurantUserModel';

/** One role in a restaurant. A restaurant admin has no branch: they see all. */
export class RestaurantAccessDto {
  restaurantId: number;
  restaurantName: string;
  branchId: number | null;
  branchName: string | null;
  rank: string;

  static from(
    staff: RestaurantUserModel & {
      restaurant: RestaurantModel;
      branch: RestaurantBranchModel | null;
    },
  ): RestaurantAccessDto {
    const dto = new RestaurantAccessDto();
    dto.restaurantId = staff.restaurantId;
    dto.restaurantName = staff.restaurant.name;
    dto.branchId = staff.restaurantBranchId;
    dto.branchName = staff.branch?.name ?? null;
    dto.rank = staff.rank;
    return dto;
  }
}
