import { IsBoolean, IsOptional } from 'class-validator';
import { IsId, IsMoney, IsOmittable } from '../decorators/validationDecorators';

export class OverrideBranchDishDto {
  @IsId()
  restaurantDishId: number;

  /** Leave out, or send null, to keep the price of the restaurant. */
  @IsOptional()
  @IsMoney()
  price?: number | null;

  @IsOmittable()
  @IsBoolean()
  isAvailable?: boolean;
}
