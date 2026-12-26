import {
  applyDecorators,
  Controller,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { RestaurantAdminGuard } from '../guards/restaurantAdminGuard';
import { JwtAuthGuard } from '../guards/jwtAuthGuard';
import { AuditInterceptor } from '../interceptors/auditInterceptor';

/** A controller for a restaurant admin, limited to their restaurant. Changes are logged. */
export const RestaurantAdminController = (path: string) =>
  applyDecorators(
    Controller(path),
    UseGuards(JwtAuthGuard, RestaurantAdminGuard),
    UseInterceptors(AuditInterceptor),
  );
