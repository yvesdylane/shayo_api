import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsDate,
  IsObject,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import { IsOmittable } from '../decorators/validationDecorators';

/** The type is fixed, because the config depends on it. */
export class UpdatePromotionDto {
  @IsOmittable()
  @IsString()
  @MinLength(2)
  @MaxLength(255)
  name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string | null;

  @IsOmittable()
  @IsObject()
  config?: Record<string, unknown>;

  @IsOmittable()
  @Type(() => Date)
  @IsDate()
  startDate?: Date;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  endDate?: Date | null;

  @IsOmittable()
  @IsBoolean()
  isActive?: boolean;
}
