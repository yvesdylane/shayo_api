import {
  IsBoolean,
  IsEmail,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
} from 'class-validator';
import {
  IsImageUrl,
  IsOmittable,
  IsPhone,
  Lowercase,
} from '../decorators/validationDecorators';

export class CreateRestaurantDto {
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name: string;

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

  @IsOmittable()
  @IsBoolean()
  isVerified?: boolean;

  /** The account that becomes administrator of the restaurant. */
  @IsOmittable()
  @IsUUID()
  ownerId?: string;
}
