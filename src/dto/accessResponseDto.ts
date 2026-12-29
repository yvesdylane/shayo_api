import type { RestaurantAccessDto } from './restaurantAccessDto';

/** What the signed-in user may manage. */
export class AccessResponseDto {
  adminRank: string | null = null;
  restaurants: RestaurantAccessDto[] = [];
}
