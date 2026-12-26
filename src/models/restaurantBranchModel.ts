/** A row of the `restaurant_branches` table. */
export class RestaurantBranchModel {
  id: number;
  restaurantId: number;
  image: string | null;
  name: string;
  location: string | null;
  email: string | null;
  phone: string | null;
  rating: number;
  createdAt: Date;
  updatedAt: Date;

  constructor(
    data: Partial<RestaurantBranchModel> &
      Pick<RestaurantBranchModel, 'restaurantId' | 'name'>,
  ) {
    Object.assign(this, data);
  }
}
