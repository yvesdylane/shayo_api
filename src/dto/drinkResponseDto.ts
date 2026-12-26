import type { DrinkType } from '@prisma/client';
import type { DrinkModel } from '../models/drinkModel';

export class DrinkResponseDto {
  id: number;
  name: string;
  type: DrinkType | null;
  description: string | null;
  origin: string | null;
  createdAt: Date;
  updatedAt: Date;

  static from(drink: DrinkModel): DrinkResponseDto {
    const dto = new DrinkResponseDto();
    dto.id = drink.id;
    dto.name = drink.name;
    dto.type = drink.type;
    dto.description = drink.description;
    dto.origin = drink.origin;
    dto.createdAt = drink.createdAt;
    dto.updatedAt = drink.updatedAt;
    return dto;
  }
}
