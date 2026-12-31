import { IsInt, IsNumber, Max, Min, ValidateIf } from 'class-validator';
import {
  IsMoney,
  IsOmittable,
  IsPoints,
} from '../decorators/validationDecorators';

/** Extra points on a top-up: a percentage, or a fixed number. */
export class TopUpBonusConfigDto {
  @IsOmittable()
  @IsMoney()
  minAmount?: number;

  @ValidateIf(
    (dto: TopUpBonusConfigDto) =>
      dto.points === undefined || dto.percent !== undefined,
  )
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  @Max(100)
  percent?: number;

  @IsOmittable()
  @IsPoints()
  points?: number;

  /** The most points that one top-up can earn. A percentage needs it. */
  @ValidateIf(
    (dto: TopUpBonusConfigDto) =>
      dto.percent !== undefined || dto.maxPoints !== undefined,
  )
  @IsPoints()
  maxPoints?: number;

  /** With this the bonus is given as special points that expire. */
  @IsOmittable()
  @IsInt()
  @Min(1)
  @Max(365)
  expiresInDays?: number;
}
