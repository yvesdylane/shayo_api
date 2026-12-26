import { Injectable } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';

/**
 * Limits requests per client address. X-Forwarded-For is never read directly,
 * because any client can forge it to escape the limit. Express resolves `req.ip`
 * from that header only for the proxies declared in TRUST_PROXY.
 */
@Injectable()
export class ThrottlerBehindProxyGuard extends ThrottlerGuard {
  protected getTracker(req: Record<string, any>): Promise<string> {
    return Promise.resolve(req.ip ?? req.socket?.remoteAddress ?? 'unknown');
  }
}
