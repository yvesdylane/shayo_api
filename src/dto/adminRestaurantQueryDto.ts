import { IsBoolean, IsOptional } from 'class-validator';
import { QueryBoolean } from '../decorators/validationDecorators';
import { RestaurantQueryDto } from './restaurantQueryDto';

export class AdminRestaurantQueryDto extends RestaurantQueryDto {
  @IsOptional()
  @QueryBoolean()
  @IsBoolean()
  isVerified?: boolean;
}
