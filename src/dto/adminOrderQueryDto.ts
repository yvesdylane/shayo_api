import { Type } from 'class-transformer';
import { IsIn, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';
import { IsId } from '../decorators/validationDecorators';
import { OrderQueryDto } from './orderQueryDto';

export const ORDER_STAGES = ['open', 'finished', 'cancelled'] as const;
export type OrderStage = (typeof ORDER_STAGES)[number];

export class AdminOrderQueryDto extends OrderQueryDto {
  /** Several statuses at once. Ignored when a status is given. */
  @IsOptional()
  @IsIn(ORDER_STAGES)
  stage?: OrderStage;

  @IsOptional()
  @IsUUID()
  userId?: string;

  @IsOptional()
  @Type(() => Number)
  @IsId()
  restaurantId?: number;

  @IsOptional()
  @Type(() => Number)
  @IsId()
  branchId?: number;

  /** An order number, or part of a customer, branch or restaurant name. */
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;
}
