import { FoodType } from '@prisma/client';
import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import { PaginationQueryDto } from './paginationQueryDto';

export class DishListingQueryDto extends PaginationQueryDto {
  /** Part of the dish name. */
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;

  @IsOptional()
  @IsEnum(FoodType)
  type?: FoodType;
}
