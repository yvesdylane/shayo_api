import { OrderStatus } from '@prisma/client';

const NEXT: Record<OrderStatus, OrderStatus[]> = {
  pending: ['confirmed', 'preparing', 'cancelled'],
  confirmed: ['preparing', 'cancelled'],
  preparing: ['ready', 'cancelled'],
  ready: ['out_for_delivery', 'delivered'],
  out_for_delivery: ['delivered'],
  delivered: ['completed'],
  completed: [],
  cancelled: [],
};

/** Orders only move forward, and only a delivery can be out for delivery. */
export function canMoveOrder(
  from: OrderStatus,
  to: OrderStatus,
  isDelivery: boolean,
): boolean {
  if (to === 'out_for_delivery' && !isDelivery) return false;
  return NEXT[from].includes(to);
}
