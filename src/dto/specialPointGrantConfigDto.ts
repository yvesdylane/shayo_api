import { IsInt, Max, Min } from 'class-validator';
import { IsPoints } from '../decorators/validationDecorators';

/** Points that an admin can hand out by naming the promotion. */
export class SpecialPointGrantConfigDto {
  @IsPoints()
  points: number;

  @IsInt()
  @Min(1)
  @Max(365)
  expiresInDays: number;
}
