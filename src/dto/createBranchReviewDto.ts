import { IsId } from '../decorators/validationDecorators';
import { ReviewScoresDto } from './reviewScoresDto';

export class CreateBranchReviewDto extends ReviewScoresDto {
  @IsId()
  branchId: number;
}
