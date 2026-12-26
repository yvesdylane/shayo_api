import { IsId } from '../decorators/validationDecorators';
import { ReviewScoresDto } from './reviewScoresDto';

export class CreateDrinkReviewDto extends ReviewScoresDto {
  /** The drink as listed on the menu of a branch. */
  @IsId()
  drinkId: number;
}
