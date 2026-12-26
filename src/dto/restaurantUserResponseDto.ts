import type { RestaurantUserModel } from '../models/restaurantUserModel';
import type { UserModel } from '../models/userModel';

export class RestaurantUserResponseDto {
  id: number;
  userId: string;
  restaurantId: number;
  branchId: number | null;
  rank: string;
  userName: string;
  firstName: string | null;
  surName: string | null;
  email: string;
  phone: string | null;

  static from(
    staff: RestaurantUserModel & { user: UserModel },
  ): RestaurantUserResponseDto {
    const dto = new RestaurantUserResponseDto();
    dto.id = staff.id;
    dto.userId = staff.userId;
    dto.restaurantId = staff.restaurantId;
    dto.branchId = staff.restaurantBranchId;
    dto.rank = staff.rank;
    dto.userName = staff.user.userName;
    dto.firstName = staff.user.firstName;
    dto.surName = staff.user.surName;
    dto.email = staff.user.email;
    dto.phone = staff.user.phone;
    return dto;
  }
}
