import type { BranchReviewModel } from '../models/branchReviewModel';
import type { DishReviewModel } from '../models/dishReviewModel';
import type { DrinkReviewModel } from '../models/drinkReviewModel';
import type { RestaurantBranchModel } from '../models/restaurantBranchModel';
import type { RestaurantModel } from '../models/restaurantModel';
import type { UserModel } from '../models/userModel';
import { BranchSummaryDto } from './branchSummaryDto';
import { CustomerSummaryDto } from './customerSummaryDto';
import type { ReviewType } from './reviewQueryDto';

/** What a review is about, gathered from its own table. */
export interface ReviewSubject {
  type: ReviewType;
  /** The dish or the drink. Null for a review of the branch itself. */
  itemName: string | null;
  branch: RestaurantBranchModel & { restaurant: RestaurantModel };
}

/** Any kind of review in the same shape, for moderation. */
export class AdminReviewResponseDto {
  id: string;
  type: ReviewType;
  itemName: string | null;
  branch: BranchSummaryDto;
  customer: CustomerSummaryDto;
  message: string | null;
  quality: number | null;
  quantity: number | null;
  presentation: number | null;
  overallRating: number | null;
  createdAt: Date;

  static from(
    review: (DishReviewModel | DrinkReviewModel | BranchReviewModel) & {
      user: UserModel;
    },
    subject: ReviewSubject,
  ): AdminReviewResponseDto {
    const dto = new AdminReviewResponseDto();
    dto.id = review.id.toString();
    dto.type = subject.type;
    dto.itemName = subject.itemName;
    dto.branch = BranchSummaryDto.from(subject.branch);
    dto.customer = CustomerSummaryDto.from(review.user);
    dto.message = review.message;
    dto.quality = review.quality?.toNumber() ?? null;
    dto.quantity = review.quantity?.toNumber() ?? null;
    dto.presentation = review.presentation?.toNumber() ?? null;
    dto.overallRating = review.overallRating?.toNumber() ?? null;
    dto.createdAt = review.createdAt;
    return dto;
  }
}
