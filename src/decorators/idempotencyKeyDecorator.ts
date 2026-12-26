import {
  BadRequestException,
  createParamDecorator,
  ExecutionContext,
} from '@nestjs/common';
import type { Request } from 'express';

/** Reads the optional Idempotency-Key header. */
export const IdempotencyKey = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): string | null => {
    const value = ctx.switchToHttp().getRequest<Request>().headers[
      'idempotency-key'
    ];
    if (value === undefined) return null;
    if (typeof value !== 'string' || !/^[A-Za-z0-9_-]{8,64}$/.test(value)) {
      throw new BadRequestException(
        'Idempotency-Key must be 8 to 64 letters, digits, dashes or underscores',
      );
    }
    return value;
  },
);
