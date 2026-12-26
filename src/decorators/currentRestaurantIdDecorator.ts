import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { AuthenticatedRequest } from '../types/authenticatedRequest';

/** The restaurant resolved by RestaurantAdminGuard. */
export const CurrentRestaurantId = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext) =>
    ctx.switchToHttp().getRequest<AuthenticatedRequest>().restaurantId,
);
