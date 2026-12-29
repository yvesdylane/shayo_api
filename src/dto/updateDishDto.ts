import { FoodType } from '@prisma/client';
import {
  IsEnum,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import { IsOmittable } from '../decorators/validationDecorators';

export class UpdateDishDto {
  @IsOmittable()
  @IsString()
  @MinLength(2)
  @MaxLength(255)
  name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string | null;

  @IsOptional()
  @IsEnum(FoodType)
  type?: FoodType | null;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  origin?: string | null;
}
