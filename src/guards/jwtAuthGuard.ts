import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';
import { PrismaService } from '../services/prismaService';
import { TokenService } from '../services/tokenService';
import type { AuthenticatedRequest } from '../types/authenticatedRequest';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly tokens: TokenService,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const token = this.extractToken(request);
    if (!token) {
      throw new UnauthorizedException('No token provided');
    }

    const payload = this.tokens.read(token);
    if (!payload) throw new UnauthorizedException('Invalid token');

    // Read the account on every request, so that a ban, a deletion, a new
    // password or a logout takes effect at once and not when the token expires.
    const user = await this.prisma.user.findUnique({
      where: {
        id: payload.sub,
        NOT: { revokedTokens: { has: this.tokens.entryOf(payload) } },
      },
      select: {
        id: true,
        email: true,
        isVerified: true,
        isBanned: true,
        passwordChangedAt: true,
      },
    });
    if (!user || user.isBanned) {
      throw new UnauthorizedException('Invalid token');
    }
    if (
      user.passwordChangedAt &&
      payload.iat < Math.floor(user.passwordChangedAt.getTime() / 1000)
    ) {
      throw new UnauthorizedException('Session expired, log in again');
    }

    request.user = {
      userId: user.id,
      email: user.email,
      isVerified: user.isVerified,
      token: payload,
    };
    return true;
  }

  private extractToken(request: Request): string | undefined {
    const [type, token] = request.headers.authorization?.split(' ') ?? [];
    return type === 'Bearer' ? token : undefined;
  }
}
