import {
  IsBoolean,
  IsNotEmpty,
  IsString,
  MaxLength,
  ValidateIf,
} from 'class-validator';
import { IsOmittable } from '../decorators/validationDecorators';

export class ReviewTransactionDto {
  /** False rejects the transaction. */
  @IsOmittable()
  @IsBoolean()
  approve: boolean = true;

  /** Required when rejecting, because the user will see it. */
  @ValidateIf(
    (dto: ReviewTransactionDto) => !dto.approve || dto.reason !== undefined,
  )
  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  reason?: string;
}
