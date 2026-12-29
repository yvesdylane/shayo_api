import { OrderStatus } from '@prisma/client';
import type { OrderStage } from '../dto/adminOrderQueryDto';

/** The statuses behind each stage. Only an open order can be cancelled. */
export const ORDER_STAGE_STATUSES: Record<OrderStage, OrderStatus[]> = {
  open: ['pending', 'confirmed', 'preparing', 'ready', 'out_for_delivery'],
  finished: ['delivered', 'completed'],
  cancelled: ['cancelled'],
};
