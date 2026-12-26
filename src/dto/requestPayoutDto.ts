import { TransactionProvider } from '@prisma/client';
import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import { IsMoney, IsPhone } from '../decorators/validationDecorators';

export class RequestPayoutDto {
  @IsEnum(TransactionProvider)
  provider: TransactionProvider;

  @IsMoney(1)
  amount: number;

  /** The number that will receive the money. */
  @IsString()
  @IsPhone()
  phone: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  reason?: string;
}
