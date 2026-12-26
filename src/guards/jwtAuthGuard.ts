import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { Request } from 'express';
import { PrismaService } from '../services/prismaService';
import type { AuthenticatedRequest } from '../types/authenticatedRequest';

interface TokenPayload {
  sub: string;
  iat: number;
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const token = this.extractToken(request);
    if (!token) {
      throw new UnauthorizedException('No token provided');
    }

    const payload = this.verify(token);

    // Read the account on every request, so that a ban, a deletion or a new
    // password takes effect at once and not when the token expires.
    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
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
    };
    return true;
  }

  private verify(token: string): TokenPayload {
    try {
      return this.jwtService.verify<TokenPayload>(token);
    } catch {
      throw new UnauthorizedException('Invalid token');
    }
  }

  private extractToken(request: Request): string | undefined {
    const [type, token] = request.headers.authorization?.split(' ') ?? [];
    return type === 'Bearer' ? token : undefined;
  }
}
