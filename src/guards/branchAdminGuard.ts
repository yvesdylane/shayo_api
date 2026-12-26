import {
  BadRequestException,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { PrismaService } from '../services/prismaService';
import type { AuthenticatedRequest } from '../types/authenticatedRequest';
import { StaffRank } from '../types/ranks';
import { headerId } from '../utils/headerId';

export const BRANCH_HEADER = 'x-branch-id';

/**
 * Finds the branch that the user administers. Someone with several branches
 * picks one with the X-Branch-Id header. A restaurant admin may act on any
 * branch of their restaurant in the same way. Runs after JwtAuthGuard.
 */
@Injectable()
export class BranchAdminGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const { userId } = request.user;

    const branches = await this.prisma.restaurantBranch.findMany({
      where: {
        id: headerId(request, BRANCH_HEADER),
        OR: [
          {
            restaurantUsers: { some: { userId, rank: StaffRank.BranchAdmin } },
          },
          {
            restaurant: {
              restaurantUsers: {
                some: { userId, rank: StaffRank.RestaurantAdmin },
              },
            },
          },
        ],
      },
      select: { id: true },
      take: 2,
    });

    if (branches.length === 0) {
      throw new ForbiddenException('Branch admin access required');
    }
    if (branches.length > 1) {
      throw new BadRequestException(
        'You administer several branches, set the X-Branch-Id header',
      );
    }

    request.branchId = branches[0].id;
    return true;
  }
}
