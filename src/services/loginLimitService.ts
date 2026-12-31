import { Inject, Injectable } from '@nestjs/common';
import { ThrottlerException, ThrottlerStorage } from '@nestjs/throttler';

const NAME = 'login-account';
const ATTEMPTS = 20;
const PERIOD_MS = 15 * 60 * 1000;

/**
 * Limits login attempts for each account. The limit for each address does not
 * stop someone who tries one account from many addresses. It is called after
 * the validation, so that every spelling of an email counts as one account,
 * and it counts unknown emails too, so that it does not reveal who is here.
 */
@Injectable()
export class LoginLimitService {
  constructor(
    @Inject(ThrottlerStorage) private readonly storage: ThrottlerStorage,
  ) {}

  async check(email: string): Promise<void> {
    const { isBlocked } = await this.storage.increment(
      `${NAME}:${email}`,
      PERIOD_MS,
      ATTEMPTS,
      0,
      NAME,
    );
    if (isBlocked) {
      throw new ThrottlerException(
        'Too many attempts for this account, wait a few minutes',
      );
    }
  }
}
