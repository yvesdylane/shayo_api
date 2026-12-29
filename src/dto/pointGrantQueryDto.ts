import { IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';
import { PaginationQueryDto } from './paginationQueryDto';

export class PointGrantQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsUUID()
  userId?: string;

  /** Part of the reason, or of the name or email of the customer. */
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;
}
