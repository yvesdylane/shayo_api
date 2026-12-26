import { Transform } from 'class-transformer';
import { IsString, Matches } from 'class-validator';
import { EmailDto } from './emailDto';

export class VerifyCodeDto extends EmailDto {
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.toUpperCase() : value,
  )
  @IsString()
  @Matches(/^[A-Z0-9]{8}$/, { message: 'Code must be 8 letters or digits' })
  code: string;
}
