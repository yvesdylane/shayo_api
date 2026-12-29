import { Type } from 'class-transformer';
import { IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';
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

  /** Part of a transaction id, or the name of a customer or restaurant. */
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;
}
