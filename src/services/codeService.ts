import { Injectable } from '@nestjs/common';
import { createHmac, randomInt, timingSafeEqual } from 'node:crypto';
import type { UserModel } from '../models/userModel';

export type CodePurpose = 'verify' | 'reset-password' | 'admin-login';

// Without 0, O, 1, I and L, which are easy to confuse
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const CODE_LENGTH = 8;
const CODE_LIFETIME_MS = 15 * 60 * 1000;

@Injectable()
export class CodeService {
  /** Creates a one-time code. Only its hash may be stored. */
  issue(userId: string, purpose: CodePurpose) {
    const code = Array.from(
      { length: CODE_LENGTH },
      () => ALPHABET[randomInt(ALPHABET.length)],
    ).join('');

    return {
      code,
      hash: this.hash(userId, purpose, code),
      expiresAt: new Date(Date.now() + CODE_LIFETIME_MS),
    };
  }

  matches(user: UserModel, purpose: CodePurpose, code: string): boolean {
    if (!user.code || !user.codeExpireAt) return false;
    if (user.codeExpireAt.getTime() < Date.now()) return false;

    const expected = Buffer.from(user.code);
    const actual = Buffer.from(this.hash(user.id, purpose, code));
    return (
      expected.length === actual.length && timingSafeEqual(expected, actual)
    );
  }

  /** The purpose is part of the hash, so a code works for one purpose only. */
  private hash(userId: string, purpose: CodePurpose, code: string): string {
    return createHmac('sha256', process.env.JWT_SECRET!)
      .update(`${purpose}:${userId}:${code}`)
      .digest('hex');
  }
}
