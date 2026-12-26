import {
  applyDecorators,
  Controller,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { BranchAdminGuard } from '../guards/branchAdminGuard';
import { JwtAuthGuard } from '../guards/jwtAuthGuard';
import { AuditInterceptor } from '../interceptors/auditInterceptor';

/** A controller for a branch admin, limited to their branch. Changes are logged. */
export const BranchAdminController = (path: string) =>
  applyDecorators(
    Controller(path),
    UseGuards(JwtAuthGuard, BranchAdminGuard),
    UseInterceptors(AuditInterceptor),
  );
