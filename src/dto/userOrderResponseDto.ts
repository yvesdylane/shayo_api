import type { RestaurantBranchModel } from '../models/restaurantBranchModel';
import type { RestaurantModel } from '../models/restaurantModel';
import { OrderResponseDto, OrderWithDetails } from './orderResponseDto';

export type UserOrder = OrderWithDetails & {
  branch: (RestaurantBranchModel & { restaurant: RestaurantModel }) | null;
};

/** An order as its customer sees it, with the place it came from. */
export class UserOrderResponseDto extends OrderResponseDto {
  branchName: string | null;
  restaurantId: number | null;
  restaurantName: string | null;

  static from(order: UserOrder): UserOrderResponseDto {
    const dto = Object.assign(
      new UserOrderResponseDto(),
      OrderResponseDto.from(order),
    );
    dto.branchName = order.branch?.name ?? null;
    dto.restaurantId = order.branch?.restaurantId ?? null;
    dto.restaurantName = order.branch?.restaurant.name ?? null;
    return dto;
  }
}
