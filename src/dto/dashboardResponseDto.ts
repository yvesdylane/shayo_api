import type { OrderStatus } from '@prisma/client';

export class DashboardResponseDto {
  users: number;
  restaurants: number;
  unverifiedRestaurants: number;
  branches: number;
  ordersByStatus: Record<OrderStatus, number> = {
    pending: 0,
    confirmed: 0,
    preparing: 0,
    ready: 0,
    out_for_delivery: 0,
    delivered: 0,
    cancelled: 0,
    completed: 0,
  };
  /** FCFA of delivered and completed orders. */
  totalSales: number;
  pendingTopUps: number;
  pendingPayouts: number;
  pointsInCirculation: number;
}
