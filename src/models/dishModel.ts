import type { FoodType } from '@prisma/client';

/** A row of the `dishes` table. */
export class DishModel {
  id: number;
  name: string;
  description: string | null;
  type: FoodType | null;
  origin: string | null;
  createdAt: Date;
  updatedAt: Date;

  constructor(data: Partial<DishModel> & Pick<DishModel, 'name'>) {
    Object.assign(this, data);
  }
}
