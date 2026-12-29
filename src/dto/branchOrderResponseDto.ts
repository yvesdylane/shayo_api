import type { UserModel } from '../models/userModel';
import { ORDER_STAGE_STATUSES } from '../utils/orderStages';
import { OrderResponseDto, OrderWithDetails } from './orderResponseDto';

/** What a restaurant may know about a customer, and nothing more. */
export type OrderContact = Pick<
  UserModel,
  'userName' | 'firstName' | 'surName' | 'phone'
>;

/**
 * An order as the restaurant sees it. The kitchen can call the customer while
 * the order is open. Both fields are null once it is delivered or cancelled.
 */
export class BranchOrderResponseDto extends OrderResponseDto {
  customerName: string | null;
  customerPhone: string | null;

  static from(
    order: OrderWithDetails & { user: OrderContact | null },
  ): BranchOrderResponseDto {
    const dto = Object.assign(
      new BranchOrderResponseDto(),
      OrderResponseDto.from(order),
    );
    const isOpen = ORDER_STAGE_STATUSES.open.includes(order.status);
    const user = isOpen ? order.user : null;
    const fullName = [user?.firstName, user?.surName].filter(Boolean).join(' ');
    dto.customerName = fullName || (user?.userName ?? null);
    dto.customerPhone = user?.phone ?? null;
    return dto;
  }
}
