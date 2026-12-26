/** A row of the `restaurant_users` table. */
export class RestaurantUserModel {
  id: number;
  userId: string;
  restaurantId: number;
  rank: string;
  restaurantBranchId: number | null;

  constructor(
    data: Partial<RestaurantUserModel> &
      Pick<RestaurantUserModel, 'userId' | 'restaurantId' | 'rank'>,
  ) {
    Object.assign(this, data);
  }
}
