import type { RestaurantBranchModel } from '../models/restaurantBranchModel';

export class RestaurantBranchResponseDto {
  id: number;
  restaurantId: number;
  image: string | null;
  name: string;
  location: string | null;
  email: string | null;
  phone: string | null;
  rating: number;
  createdAt: Date;
  updatedAt: Date;

  static from(
    restaurantBranch: RestaurantBranchModel,
  ): RestaurantBranchResponseDto {
    const dto = new RestaurantBranchResponseDto();
    dto.id = restaurantBranch.id;
    dto.restaurantId = restaurantBranch.restaurantId;
    dto.image = restaurantBranch.image;
    dto.name = restaurantBranch.name;
    dto.location = restaurantBranch.location;
    dto.email = restaurantBranch.email;
    dto.phone = restaurantBranch.phone;
    dto.rating = restaurantBranch.rating;
    dto.createdAt = restaurantBranch.createdAt;
    dto.updatedAt = restaurantBranch.updatedAt;
    return dto;
  }
}
