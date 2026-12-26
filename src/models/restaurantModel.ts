/** A row of the `restaurants` table. */
export class RestaurantModel {
  id: number;
  name: string;
  logo: string | null;
  image: string | null;
  email: string | null;
  phone: string | null;
  rating: number;
  isVerified: boolean;
  createdAt: Date;
  updatedAt: Date;

  constructor(data: Partial<RestaurantModel> & Pick<RestaurantModel, 'name'>) {
    Object.assign(this, data);
  }
}
