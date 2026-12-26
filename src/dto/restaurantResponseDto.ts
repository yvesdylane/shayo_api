import type { RestaurantModel } from '../models/restaurantModel';

export class RestaurantResponseDto {
  id: number;
  name: string;
  logo: string | null;
  image: string | null;
  email: string | null;
  phone: string | null;
  rating: number;
  isVerified: boolean;
  createdAt: Date;
  updatedAt: Date;

  static from(restaurant: RestaurantModel): RestaurantResponseDto {
    const dto = new RestaurantResponseDto();
    dto.id = restaurant.id;
    dto.name = restaurant.name;
    dto.logo = restaurant.logo;
    dto.image = restaurant.image;
    dto.email = restaurant.email;
    dto.phone = restaurant.phone;
    dto.rating = restaurant.rating;
    dto.isVerified = restaurant.isVerified;
    dto.createdAt = restaurant.createdAt;
    dto.updatedAt = restaurant.updatedAt;
    return dto;
  }
}
