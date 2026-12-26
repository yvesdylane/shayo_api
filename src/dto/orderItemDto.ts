import { IsInt, Max, Min } from 'class-validator';
import { IsId } from '../decorators/validationDecorators';

/** One line of an order. The price always comes from the database. */
export class OrderItemDto {
  /** The id of the dish or drink as listed on the menu of the branch. */
  @IsId()
  id: number;

  @IsInt()
  @Min(1)
  @Max(100)
  quantity: number;
}
