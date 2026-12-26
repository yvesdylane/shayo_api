import {
  IsEmail,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import {
  IsImageUrl,
  IsOmittable,
  IsPhone,
  Lowercase,
} from '../decorators/validationDecorators';

export class UpdateBranchDto {
  @IsOmittable()
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name?: string;

  @IsOptional()
  @IsImageUrl()
  image?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  location?: string | null;

  @IsOptional()
  @Lowercase()
  @IsEmail()
  @MaxLength(100)
  email?: string | null;

  @IsOptional()
  @IsString()
  @IsPhone()
  phone?: string | null;
}
