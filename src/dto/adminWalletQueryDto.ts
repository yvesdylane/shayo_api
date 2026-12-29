import { Type } from 'class-transformer';
import { IsOptional, IsString, MaxLength } from 'class-validator';
import { IsId } from '../decorators/validationDecorators';
import { PaginationQueryDto } from './paginationQueryDto';

export class AdminWalletQueryDto extends PaginationQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsId()
  restaurantId?: number;

  /** Part of the name of a branch or a restaurant. */
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;
}
