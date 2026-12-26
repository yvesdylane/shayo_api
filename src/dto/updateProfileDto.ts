import { Type } from 'class-transformer';
import {
  IsDate,
  IsOptional,
  IsString,
  Matches,
  MaxDate,
  MaxLength,
  MinDate,
  MinLength,
} from 'class-validator';
import {
  IsImageUrl,
  IsOmittable,
  IsPhone,
} from '../decorators/validationDecorators';

/** Email and password are left out: changing them needs its own proof. */
export class UpdateProfileDto {
  @IsOmittable()
  @IsString()
  @MinLength(3)
  @MaxLength(50)
  @Matches(/^[a-zA-Z0-9_]+$/, {
    message: 'Username can only contain letters, numbers, and underscores',
  })
  userName?: string;

  @IsOptional()
  @IsString()
  @IsPhone()
  phone?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  firstName?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  surName?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  bio?: string | null;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  @MinDate(new Date('1900-01-01'))
  @MaxDate(() => new Date())
  dob?: Date | null;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  region?: string | null;

  @IsOptional()
  @IsImageUrl()
  image?: string | null;
}
