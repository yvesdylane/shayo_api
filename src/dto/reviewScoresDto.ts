import {
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

const SCORE = { maxDecimalPlaces: 1 };

export class ReviewScoresDto {
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  message?: string;

  @IsNumber(SCORE)
  @Min(0)
  @Max(5)
  quality: number;

  @IsNumber(SCORE)
  @Min(0)
  @Max(5)
  quantity: number;

  @IsNumber(SCORE)
  @Min(0)
  @Max(5)
  presentation: number;
}
