import { IsNumber, Max, Min, ValidateIf } from 'class-validator';
import {
  IsMoney,
  IsOmittable,
  IsPoints,
} from '../decorators/validationDecorators';

/** Points taken off the price of an order: a percentage, or a fixed number. */
export class OrderDeductionConfigDto {
  @IsOmittable()
  @IsMoney()
  minAmount?: number;

  @ValidateIf(
    (dto: OrderDeductionConfigDto) =>
      dto.points === undefined || dto.percent !== undefined,
  )
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  @Max(100)
  percent?: number;

  @IsOmittable()
  @IsPoints()
  points?: number;

  /** The most points that can be taken off one order. A percentage needs it. */
  @ValidateIf(
    (dto: OrderDeductionConfigDto) =>
      dto.percent !== undefined || dto.maxPoints !== undefined,
  )
  @IsPoints()
  maxPoints?: number;
}
