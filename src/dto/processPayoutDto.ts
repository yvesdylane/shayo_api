import { IsString, Matches, ValidateIf } from 'class-validator';
import { ReviewTransactionDto } from './reviewTransactionDto';

export class ProcessPayoutDto extends ReviewTransactionDto {
  /** The operator's transaction id, once the money has been sent. */
  @ValidateIf((dto: ProcessPayoutDto) => dto.approve || dto.trxId !== undefined)
  @IsString()
  @Matches(/^[A-Za-z0-9._-]{4,100}$/, { message: 'Invalid transaction id' })
  trxId?: string;
}
