import type { DrinkReviewModel } from '../models/drinkReviewModel';

export class DrinkReviewResponseDto {
  id: string;
  drinkId: number;
  message: string | null;
  quality: number | null;
  quantity: number | null;
  presentation: number | null;
  overallRating: number | null;
  createdAt: Date;
  updatedAt: Date;

  static from(review: DrinkReviewModel): DrinkReviewResponseDto {
    const dto = new DrinkReviewResponseDto();
    dto.id = review.id.toString();
    dto.drinkId = review.drinkId;
    dto.message = review.message;
    dto.quality = review.quality?.toNumber() ?? null;
    dto.quantity = review.quantity?.toNumber() ?? null;
    dto.presentation = review.presentation?.toNumber() ?? null;
    dto.overallRating = review.overallRating?.toNumber() ?? null;
    dto.createdAt = review.createdAt;
    dto.updatedAt = review.updatedAt;
    return dto;
  }
}
