import type { Prisma, PromotionType } from '@prisma/client';

/** A row of the `promotions` table. */
export class PromotionModel {
  id: number;
  name: string;
  description: string | null;
  type: PromotionType;
  config: Prisma.InputJsonValue;
  startDate: Date;
  endDate: Date | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;

  constructor(
    data: Partial<PromotionModel> &
      Pick<PromotionModel, 'name' | 'type' | 'startDate'>,
  ) {
    Object.assign(this, data);
  }
}
