import { Type } from 'class-transformer';
import {
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { IsId } from '../decorators/validationDecorators';
import { ReviewQueryDto } from './reviewQueryDto';

export class AdminReviewQueryDto extends ReviewQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsId()
  restaurantId?: number;

  /** Only reviews with an overall rating under this one. */
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(5)
  ratedBelow?: number;

  /** Part of the message. */
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;
}
