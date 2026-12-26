import { IsIn } from 'class-validator';
import { PaginationQueryDto } from './paginationQueryDto';

export const REVIEW_TYPES = ['dish', 'drink', 'branch'] as const;
export type ReviewType = (typeof REVIEW_TYPES)[number];

export class ReviewQueryDto extends PaginationQueryDto {
  /** Each kind of review has its own table, so each is paged on its own. */
  @IsIn(REVIEW_TYPES)
  type: ReviewType = 'branch';
}
