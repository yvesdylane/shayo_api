import { Type } from 'class-transformer';
import {
  IsDate,
  IsOptional,
  IsString,
  MaxLength,
  ValidateIf,
} from 'class-validator';
import {
  IsId,
  IsOmittable,
  IsPoints,
} from '../decorators/validationDecorators';

const withoutPromotion = (dto: GrantPointsDto) => dto.promotionId === undefined;

/** Send either a promotion, or the points and the date they expire. */
export class GrantPointsDto {
  @IsOmittable()
  @IsId()
  promotionId?: number;

  @ValidateIf(withoutPromotion)
  @IsPoints()
  points?: number;

  @ValidateIf(withoutPromotion)
  @Type(() => Date)
  @IsDate()
  expiresAt?: Date;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  source?: string;
}
