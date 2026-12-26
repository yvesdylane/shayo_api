import {
  applyDecorators,
  Controller,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { AdminGuard } from '../guards/adminGuard';
import { JwtAuthGuard } from '../guards/jwtAuthGuard';
import { AuditInterceptor } from '../interceptors/auditInterceptor';

/** A controller for platform admins only, whose changes are logged. */
export const AdminController = (path: string) =>
  applyDecorators(
    Controller(path),
    UseGuards(JwtAuthGuard, AdminGuard),
    UseInterceptors(AuditInterceptor),
  );
