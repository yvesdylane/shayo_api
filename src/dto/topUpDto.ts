import { TransactionProvider } from '@prisma/client';
import { IsEnum, IsString, Matches } from 'class-validator';
import { IsMoney, IsPhone } from '../decorators/validationDecorators';

export class TopUpDto {
  @IsEnum(TransactionProvider)
  provider: TransactionProvider;

  @IsMoney(1)
  amount: number;

  /** The number that sent the money. */
  @IsString()
  @IsPhone()
  phone: string;

  /** The transaction id in the operator's confirmation message. */
  @IsString()
  @Matches(/^[A-Za-z0-9._-]{4,100}$/, { message: 'Invalid transaction id' })
  trxId: string;
}
