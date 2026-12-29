import { IsOptional, IsString, MaxLength } from 'class-validator';
import { PaginationQueryDto } from './paginationQueryDto';

export class CatalogueQueryDto extends PaginationQueryDto {
  /** Part of the name. */
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;
}
