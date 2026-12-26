import { Type } from 'class-transformer';
import { IsOptional, IsUUID } from 'class-validator';
import { IsId } from '../decorators/validationDecorators';
import { TransactionQueryDto } from './transactionQueryDto';

export class AdminTransactionQueryDto extends TransactionQueryDto {
  @IsOptional()
  @IsUUID()
  userId?: string;

  @IsOptional()
  @Type(() => Number)
  @IsId()
  branchId?: number;
}
