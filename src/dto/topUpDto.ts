import { TransactionProvider } from '@prisma/client';
import { IsEnum, IsString } from 'class-validator';
import {
  IsMoney,
  IsPhone,
  IsTransactionId,
} from '../decorators/validationDecorators';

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
  @IsTransactionId()
  trxId: string;
}
