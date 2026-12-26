import type { DrinkModel } from '../models/drinkModel';
import type { OrderDrinkModel } from '../models/orderDrinkModel';

export class OrderDrinkResponseDto {
  id: string;
  drinkId: number;
  name: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;

  static from(line: OrderDrinkModel, drink: DrinkModel): OrderDrinkResponseDto {
    const dto = new OrderDrinkResponseDto();
    dto.id = line.id.toString();
    dto.drinkId = line.drinkId;
    dto.name = drink.name;
    dto.quantity = line.quantity;
    dto.unitPrice = line.unitPrice.toNumber();
    dto.totalPrice = line.totalPrice.toNumber();
    return dto;
  }
}
