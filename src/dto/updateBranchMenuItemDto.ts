import { IsBoolean, IsOptional } from 'class-validator';
import { IsMoney, IsOmittable } from '../decorators/validationDecorators';

/** Changes a dish or a drink for one branch. */
export class UpdateBranchMenuItemDto {
  /** Null goes back to the price of the restaurant. */
  @IsOptional()
  @IsMoney()
  price?: number | null;

  @IsOmittable()
  @IsBoolean()
  isAvailable?: boolean;
}
