import { DrinkType } from '@prisma/client';
import { IsEnum, IsOptional } from 'class-validator';
import { CatalogueQueryDto } from './catalogueQueryDto';

export class DrinkQueryDto extends CatalogueQueryDto {
  @IsOptional()
  @IsEnum(DrinkType)
  type?: DrinkType;
}
