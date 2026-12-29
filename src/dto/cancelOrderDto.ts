import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class CancelOrderDto {
  /** The customer and the branch both see it. */
  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  reason: string;
}
