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

export const RESTAURANT_HEADER = 'x-restaurant-id';

/**
 * Finds the restaurant that the user administers. Someone who administers
 * several restaurants picks one with the X-Restaurant-Id header.
 * Runs after JwtAuthGuard.
 */
@Injectable()
export class RestaurantAdminGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const memberships = await this.prisma.restaurantUser.findMany({
      where: {
        userId: request.user.userId,
        rank: StaffRank.RestaurantAdmin,
        restaurantId: headerId(request, RESTAURANT_HEADER),
      },
      distinct: ['restaurantId'],
      take: 2,
    });

    if (memberships.length === 0) {
      throw new ForbiddenException('Restaurant admin access required');
    }
    if (memberships.length > 1) {
      throw new BadRequestException(
        'You administer several restaurants, set the X-Restaurant-Id header',
      );
    }

    request.restaurantId = memberships[0].restaurantId;
    return true;
  }
}
