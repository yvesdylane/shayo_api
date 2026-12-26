import { PromotionType } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsDate,
  IsEnum,
  IsObject,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import { IsOmittable } from '../decorators/validationDecorators';

export class CreatePromotionDto {
  @IsString()
  @MinLength(2)
  @MaxLength(255)
  name: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string | null;

  @IsEnum(PromotionType)
  type: PromotionType;

  /** Checked against the config dto of the promotion type. */
  @IsObject()
  config: Record<string, unknown>;

  @Type(() => Date)
  @IsDate()
  startDate: Date;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  endDate?: Date | null;

  @IsOmittable()
  @IsBoolean()
  isActive?: boolean;
}
