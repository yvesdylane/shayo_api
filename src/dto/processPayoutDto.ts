import { IsString, ValidateIf } from 'class-validator';
import { IsTransactionId } from '../decorators/validationDecorators';
import { ReviewTransactionDto } from './reviewTransactionDto';

export class ProcessPayoutDto extends ReviewTransactionDto {
  /** The operator's transaction id, once the money has been sent. */
  @ValidateIf((dto: ProcessPayoutDto) => dto.approve || dto.trxId !== undefined)
  @IsString()
  @IsTransactionId()
  trxId?: string;
}
