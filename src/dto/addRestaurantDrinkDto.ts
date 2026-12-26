import { DrinkType } from '@prisma/client';
import {
  IsBoolean,
  IsEnum,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
  ValidateIf,
} from 'class-validator';
import { IsId, IsMoney, IsOmittable } from '../decorators/validationDecorators';

/** Send either the id of a catalogue drink, or the details of a new one. */
export class AddRestaurantDrinkDto {
  @IsOmittable()
  @IsId()
  drinkId?: number;

  @ValidateIf((dto: AddRestaurantDrinkDto) => dto.drinkId === undefined)
  @IsString()
  @MinLength(2)
  @MaxLength(255)
  name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string;

  @IsOmittable()
  @IsEnum(DrinkType)
  type?: DrinkType;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  origin?: string;

  @IsMoney()
  price: number;

  @IsOmittable()
  @IsBoolean()
  isAvailable?: boolean;
}
