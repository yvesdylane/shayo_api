import { FoodType } from '@prisma/client';
import { IsEnum, IsOptional } from 'class-validator';
import { CatalogueQueryDto } from './catalogueQueryDto';

export class DishQueryDto extends CatalogueQueryDto {
  @IsOptional()
  @IsEnum(FoodType)
  type?: FoodType;
}
