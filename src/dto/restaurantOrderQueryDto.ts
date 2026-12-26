import { Type } from 'class-transformer';
import { IsOptional } from 'class-validator';
import { IsId } from '../decorators/validationDecorators';
import { OrderQueryDto } from './orderQueryDto';

export class RestaurantOrderQueryDto extends OrderQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsId()
  branchId?: number;
}
