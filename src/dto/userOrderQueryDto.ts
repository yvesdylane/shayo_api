import { IsBoolean, IsOptional } from 'class-validator';
import { QueryBoolean } from '../decorators/validationDecorators';
import { OrderQueryDto } from './orderQueryDto';

export class UserOrderQueryDto extends OrderQueryDto {
  /** True for the orders being handled, false for the past ones. */
  @IsOptional()
  @QueryBoolean()
  @IsBoolean()
  isOpen?: boolean;
}
