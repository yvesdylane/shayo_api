import type { FoodType } from '@prisma/client';
import type { DishModel } from '../models/dishModel';

export class DishResponseDto {
  id: number;
  name: string;
  description: string | null;
  type: FoodType | null;
  origin: string | null;
  createdAt: Date;
  updatedAt: Date;

  static from(dish: DishModel): DishResponseDto {
    const dto = new DishResponseDto();
    dto.id = dish.id;
    dto.name = dish.name;
    dto.description = dish.description;
    dto.type = dish.type;
    dto.origin = dish.origin;
    dto.createdAt = dish.createdAt;
    dto.updatedAt = dish.updatedAt;
    return dto;
  }
}
