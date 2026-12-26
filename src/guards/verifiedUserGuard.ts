import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import type { AuthenticatedRequest } from '../types/authenticatedRequest';

/** For actions that move money or publish content. Runs after JwtAuthGuard. */
@Injectable()
export class VerifiedUserGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const { user } = context.switchToHttp().getRequest<AuthenticatedRequest>();
    if (!user.isVerified) {
      throw new ForbiddenException('Verify your account first');
    }
    return true;
  }
}
