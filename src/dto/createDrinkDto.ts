import { DrinkType } from '@prisma/client';
import {
  IsEnum,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export class CreateDrinkDto {
  @IsString()
  @MinLength(2)
  @MaxLength(255)
  name: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string | null;

  @IsOptional()
  @IsEnum(DrinkType)
  type?: DrinkType | null;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  origin?: string | null;
}
