import type { DishModel } from '../models/dishModel';
import type { DishReviewModel } from '../models/dishReviewModel';

export class DishReviewResponseDto {
  id: string;
  dishId: number;
  itemName: string;
  message: string | null;
  quality: number | null;
  quantity: number | null;
  presentation: number | null;
  overallRating: number | null;
  createdAt: Date;
  updatedAt: Date;

  static from(
    review: DishReviewModel & {
      dish: { restaurantDish: { dish: DishModel } };
    },
  ): DishReviewResponseDto {
    const dto = new DishReviewResponseDto();
    dto.id = review.id.toString();
    dto.dishId = review.dishId;
    dto.itemName = review.dish.restaurantDish.dish.name;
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
