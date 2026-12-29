import type { RestaurantBranchModel } from '../models/restaurantBranchModel';
import type { RestaurantModel } from '../models/restaurantModel';
import type { UserModel } from '../models/userModel';
import { BranchSummaryDto } from './branchSummaryDto';
import { CustomerSummaryDto } from './customerSummaryDto';
import { OrderResponseDto, OrderWithDetails } from './orderResponseDto';

/** An order as platform admins see it, with who ordered and where. */
export class AdminOrderResponseDto extends OrderResponseDto {
  customer: CustomerSummaryDto | null;
  branch: BranchSummaryDto | null;

  static from(
    order: OrderWithDetails & {
      user: UserModel | null;
      branch: (RestaurantBranchModel & { restaurant: RestaurantModel }) | null;
    },
  ): AdminOrderResponseDto {
    const dto = Object.assign(
      new AdminOrderResponseDto(),
      OrderResponseDto.from(order),
    );
    dto.customer = order.user && CustomerSummaryDto.from(order.user);
    dto.branch = order.branch && BranchSummaryDto.from(order.branch);
    return dto;
  }
}
