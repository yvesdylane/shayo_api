import { Injectable } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import type { Request } from 'express';
import { clientNetwork } from '../utils/clientNetwork';

/**
 * Limits requests per client address. X-Forwarded-For is never read directly,
 * because any client can forge it to escape the limit. Express resolves `req.ip`
 * from that header only for the proxies declared in TRUST_PROXY.
 */
@Injectable()
export class ThrottlerBehindProxyGuard extends ThrottlerGuard {
  protected getTracker(req: Request): Promise<string> {
    return Promise.resolve(
      clientNetwork(req.ip ?? req.socket.remoteAddress ?? 'unknown'),
    );
  }
}
