import { IsBoolean } from 'class-validator';
import { IsMoney, IsOmittable } from '../decorators/validationDecorators';

/** Changes a dish or a drink on the menu of a restaurant. */
export class UpdateMenuItemDto {
  @IsOmittable()
  @IsMoney()
  price?: number;

  @IsOmittable()
  @IsBoolean()
  isAvailable?: boolean;
}
