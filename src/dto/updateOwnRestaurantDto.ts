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

/** What a restaurant may change. Its verification stays with the platform. */
export class UpdateOwnRestaurantDto {
  @IsOmittable()
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name?: string;

  @IsOptional()
  @IsImageUrl()
  logo?: string | null;

  @IsOptional()
  @IsImageUrl()
  image?: string | null;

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
