import type { BranchReviewModel } from '../models/branchReviewModel';

export class BranchReviewResponseDto {
  id: string;
  branchId: number;
  message: string | null;
  quality: number | null;
  quantity: number | null;
  presentation: number | null;
  overallRating: number | null;
  createdAt: Date;
  updatedAt: Date;

  static from(review: BranchReviewModel): BranchReviewResponseDto {
    const dto = new BranchReviewResponseDto();
    dto.id = review.id.toString();
    dto.branchId = review.branchId;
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
