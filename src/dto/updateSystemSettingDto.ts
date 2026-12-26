import { IsInt, IsString, Max, Min } from 'class-validator';
import { IsOmittable, IsPhone } from '../decorators/validationDecorators';

export class UpdateSystemSettingDto {
  /** The mobile money number that receives top-ups. */
  @IsOmittable()
  @IsString()
  @IsPhone()
  number?: string;

  /** How many FCFA one point is worth. */
  @IsOmittable()
  @IsInt()
  @Min(1)
  @Max(100_000)
  conversionRate?: number;
}
