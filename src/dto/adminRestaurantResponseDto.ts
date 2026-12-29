import type { RestaurantModel } from '../models/restaurantModel';
import type { UserModel } from '../models/userModel';
import { CustomerSummaryDto } from './customerSummaryDto';
import { RestaurantResponseDto } from './restaurantResponseDto';

/** A restaurant in the list of platform admins. */
export class AdminRestaurantResponseDto extends RestaurantResponseDto {
  /** The first restaurant admin, or null when there is none yet. */
  owner: CustomerSummaryDto | null;
  branchCount: number;

  static from(
    restaurant: RestaurantModel & {
      restaurantUsers: { user: UserModel }[];
      _count: { branches: number };
    },
  ): AdminRestaurantResponseDto {
    const dto = Object.assign(
      new AdminRestaurantResponseDto(),
      RestaurantResponseDto.from(restaurant),
    );
    const [owner] = restaurant.restaurantUsers;
    dto.owner = owner ? CustomerSummaryDto.from(owner.user) : null;
    dto.branchCount = restaurant._count.branches;
    return dto;
  }
}
