import { IsId } from '../decorators/validationDecorators';
import { ReviewScoresDto } from './reviewScoresDto';

export class CreateDishReviewDto extends ReviewScoresDto {
  /** The dish as listed on the menu of a branch. */
  @IsId()
  dishId: number;
}
