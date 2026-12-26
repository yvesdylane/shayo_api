import { IsOptional, IsString, MaxLength } from 'class-validator';
import { PaginationQueryDto } from './paginationQueryDto';

export class RestaurantQueryDto extends PaginationQueryDto {
  /** Part of the restaurant name. */
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;
}
