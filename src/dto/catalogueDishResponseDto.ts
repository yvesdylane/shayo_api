import type { DishModel } from '../models/dishModel';
import { DishResponseDto } from './dishResponseDto';

export class CatalogueDishResponseDto extends DishResponseDto {
  /** How many restaurants have it on their menu. */
  restaurants: number;

  static from(
    dish: DishModel & { _count: { restaurantDishes: number } },
  ): CatalogueDishResponseDto {
    const dto = Object.assign(
      new CatalogueDishResponseDto(),
      DishResponseDto.from(dish),
    );
    dto.restaurants = dish._count.restaurantDishes;
    return dto;
  }
}
