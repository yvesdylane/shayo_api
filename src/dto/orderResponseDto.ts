import type { OrderStatus } from '@prisma/client';
import type { BranchDishModel } from '../models/branchDishModel';
import type { BranchDrinkModel } from '../models/branchDrinkModel';
import type { DishModel } from '../models/dishModel';
import type { DrinkModel } from '../models/drinkModel';
import type { OrderDishModel } from '../models/orderDishModel';
import type { OrderDrinkModel } from '../models/orderDrinkModel';
import type { OrderModel } from '../models/orderModel';
import type { PaymentModel } from '../models/paymentModel';
import { OrderDishResponseDto } from './orderDishResponseDto';
import { OrderDrinkResponseDto } from './orderDrinkResponseDto';
import { PaymentResponseDto } from './paymentResponseDto';

export type OrderWithDetails = OrderModel & {
  orderDishes: (OrderDishModel & {
    dish: BranchDishModel & { restaurantDish: { dish: DishModel } };
  })[];
  orderDrinks: (OrderDrinkModel & {
    drink: BranchDrinkModel & { restaurantDrink: { drink: DrinkModel } };
  })[];
  payment: Omit<PaymentModel, 'specialPointUsage'> | null;
};

export class OrderResponseDto {
  id: string;
  userId: string | null;
  branchId: number | null;
  totalPrice: number;
  status: OrderStatus;
  isDelivery: boolean;
  deliveryAddress: string | null;
  specialInstructions: string | null;
  dishes: OrderDishResponseDto[];
  drinks: OrderDrinkResponseDto[];
  payment: PaymentResponseDto | null;
  createdAt: Date;
  updatedAt: Date;

  static from(order: OrderWithDetails): OrderResponseDto {
    const dto = new OrderResponseDto();
    dto.id = order.id.toString();
    dto.userId = order.userId;
    dto.branchId = order.branchId;
    dto.totalPrice = order.totalPrice.toNumber();
    dto.status = order.status;
    dto.isDelivery = order.isDelivery;
    dto.deliveryAddress = order.deliveryAddress;
    dto.specialInstructions = order.specialInstructions;
    dto.dishes = order.orderDishes.map((line) =>
      OrderDishResponseDto.from(line, line.dish.restaurantDish.dish),
    );
    dto.drinks = order.orderDrinks.map((line) =>
      OrderDrinkResponseDto.from(line, line.drink.restaurantDrink.drink),
    );
    dto.payment = order.payment && PaymentResponseDto.from(order.payment);
    dto.createdAt = order.createdAt;
    dto.updatedAt = order.updatedAt;
    return dto;
  }
}
