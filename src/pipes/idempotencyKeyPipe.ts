import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';

/** Reads the optional Idempotency-Key header. */
@Injectable()
export class IdempotencyKeyPipe implements PipeTransform<
  string | undefined,
  string | null
> {
  transform(value: string | undefined): string | null {
    if (value === undefined) return null;
    if (!/^[A-Za-z0-9_-]{8,64}$/.test(value)) {
      throw new BadRequestException(
        'Idempotency-Key must be 8 to 64 letters, digits, dashes or underscores',
      );
    }
    return value;
  }
}
