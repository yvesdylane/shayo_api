import type { DrinkModel } from '../models/drinkModel';
import { DrinkResponseDto } from './drinkResponseDto';

export class CatalogueDrinkResponseDto extends DrinkResponseDto {
  /** How many restaurants have it on their menu. */
  restaurants: number;

  static from(
    drink: DrinkModel & { _count: { restaurantDrinks: number } },
  ): CatalogueDrinkResponseDto {
    const dto = Object.assign(
      new CatalogueDrinkResponseDto(),
      DrinkResponseDto.from(drink),
    );
    dto.restaurants = drink._count.restaurantDrinks;
    return dto;
  }
}
