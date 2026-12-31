import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { randomUUID } from 'node:crypto';
import type { TokenPayload } from '../types/tokenPayload';
import { PrismaService } from './prismaService';

/** Signs, checks and revokes our own tokens. */
@Injectable()
export class TokenService {
  constructor(
    private readonly jwtService: JwtService,
    private readonly prisma: PrismaService,
  ) {}

  /** Only the admin login may ask for a token with admin power. */
  sign(userId: string, { isAdminSession = false } = {}): string {
    const payload: Omit<TokenPayload, 'iat' | 'exp'> = {
      sub: userId,
      jti: randomUUID(),
      ...(isAdminSession && { isAdminSession }),
    };
    return this.jwtService.sign(payload);
  }

  /** The content of a token that is ours and not expired, otherwise null. */
  read(token: string): TokenPayload | null {
    try {
      const payload = this.jwtService.verify<Partial<TokenPayload>>(token);
      // A token without an id could never be logged out
      return payload.sub && payload.jti ? (payload as TokenPayload) : null;
    } catch {
      return null;
    }
  }

  /** Refuses the token from now on. The expired ones are forgotten. */
  async revoke(token: TokenPayload): Promise<void> {
    const now = Math.floor(Date.now() / 1000);
    // One statement, so that two logouts at once are both kept
    await this.prisma.$executeRaw`
      UPDATE users
      SET revoked_tokens = ARRAY(
        SELECT entry FROM unnest(revoked_tokens) AS entry
        WHERE split_part(entry, '.', 1)::bigint > ${now}
      ) || ${this.entryOf(token)}::text
      WHERE id = ${token.sub}::uuid`;
  }

  /** How a revoked token is stored: when it expires, then its id. */
  entryOf({ exp, jti }: TokenPayload): string {
    return `${exp}.${jti}`;
  }
}
