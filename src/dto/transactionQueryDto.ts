import { TransactionProvider, TransactionType } from '@prisma/client';
import { Type } from 'class-transformer';
import { IsDate, IsEnum, IsIn, IsOptional } from 'class-validator';
import { PaginationQueryDto } from './paginationQueryDto';
import type { TransactionStatus } from './transactionResponseDto';

export class TransactionQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsEnum(TransactionType)
  type?: TransactionType;

  @IsOptional()
  @IsIn(['pending', 'verified', 'rejected'])
  status?: TransactionStatus;

  @IsOptional()
  @IsEnum(TransactionProvider)
  provider?: TransactionProvider;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  from?: Date;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  to?: Date;
}
