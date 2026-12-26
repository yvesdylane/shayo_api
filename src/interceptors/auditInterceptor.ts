import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Logger,
  NestInterceptor,
} from '@nestjs/common';
import { Observable, tap } from 'rxjs';
import type { AuthenticatedRequest } from '../types/authenticatedRequest';

/**
 * Logs who changed what in the admin areas. The body is left out on purpose,
 * because it can hold personal data.
 */
@Injectable()
export class AuditInterceptor implements NestInterceptor {
  private readonly logger = new Logger('Audit');

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    if (request.method === 'GET') return next.handle();

    const entry = {
      userId: request.user?.userId,
      restaurantId: request.restaurantId,
      branchId: request.branchId,
      method: request.method,
      path: request.path,
      ip: request.ip,
    };
    return next.handle().pipe(
      tap({
        next: () => this.logger.log(JSON.stringify({ ...entry, ok: true })),
        error: (error: Error) =>
          this.logger.warn(
            JSON.stringify({ ...entry, ok: false, error: error.message }),
          ),
      }),
    );
  }
}
