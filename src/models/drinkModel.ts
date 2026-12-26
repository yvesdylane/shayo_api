import type { DrinkType } from '@prisma/client';

/** A row of the `drinks` table. */
export class DrinkModel {
  id: number;
  name: string;
  type: DrinkType | null;
  description: string | null;
  origin: string | null;
  createdAt: Date;
  updatedAt: Date;

  constructor(data: Partial<DrinkModel> & Pick<DrinkModel, 'name'>) {
    Object.assign(this, data);
  }
}
