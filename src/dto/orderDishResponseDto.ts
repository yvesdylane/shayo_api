import type { DishModel } from '../models/dishModel';
import type { OrderDishModel } from '../models/orderDishModel';

export class OrderDishResponseDto {
  id: string;
  dishId: number;
  name: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;

  static from(line: OrderDishModel, dish: DishModel): OrderDishResponseDto {
    const dto = new OrderDishResponseDto();
    dto.id = line.id.toString();
    dto.dishId = line.dishId;
    dto.name = dish.name;
    dto.quantity = line.quantity;
    dto.unitPrice = line.unitPrice.toNumber();
    dto.totalPrice = line.totalPrice.toNumber();
    return dto;
  }
}
