import { IsOptional, IsString, MaxLength } from 'class-validator';
import { PaginationQueryDto } from './paginationQueryDto';

/** Filters for the dishes or drinks on the menu of a restaurant. */
export class MenuQueryDto extends PaginationQueryDto {
  /** Part of the name of the dish or drink. */
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;
}
