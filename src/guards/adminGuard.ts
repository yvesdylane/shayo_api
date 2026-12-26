import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  SetMetadata,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AdminModel } from '../models/adminModel';
import { PrismaService } from '../services/prismaService';
import type { AuthenticatedRequest } from '../types/authenticatedRequest';
import { AdminRank } from '../types/ranks';

const SUPER_ADMIN_ONLY = 'superAdminOnly';
export const SuperAdminOnly = () => SetMetadata(SUPER_ADMIN_ONLY, true);

/** Lets platform admins through. Runs after JwtAuthGuard. */
@Injectable()
export class AdminGuard implements CanActivate {
  constructor(
    private readonly prisma: PrismaService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const row = await this.prisma.admin.findUnique({
      where: { userId: request.user.userId },
    });
    if (!row) throw new ForbiddenException('Admin access required');

    const superOnly = this.reflector.getAllAndOverride<boolean | undefined>(
      SUPER_ADMIN_ONLY,
      [context.getHandler(), context.getClass()],
    );
    if (superOnly && row.rank !== AdminRank.Super) {
      throw new ForbiddenException('Super admin access required');
    }

    request.admin = new AdminModel(row);
    return true;
  }
}
