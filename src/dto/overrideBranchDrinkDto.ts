import { IsBoolean, IsOptional } from 'class-validator';
import { IsId, IsMoney, IsOmittable } from '../decorators/validationDecorators';

export class OverrideBranchDrinkDto {
  @IsId()
  restaurantDrinkId: number;

  /** Leave out, or send null, to keep the price of the restaurant. */
  @IsOptional()
  @IsMoney()
  price?: number | null;

  @IsOmittable()
  @IsBoolean()
  isAvailable?: boolean;
}
