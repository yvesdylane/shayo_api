import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';

const MAX_BIGINT = 9_223_372_036_854_775_807n;

/** Reads a path id stored as a PostgreSQL BIGINT. */
@Injectable()
export class ParseBigIdPipe implements PipeTransform<string, bigint> {
  transform(value: string): bigint {
    const id = /^\d{1,19}$/.test(value) ? BigInt(value) : 0n;
    if (id < 1n || id > MAX_BIGINT) throw new BadRequestException('Invalid id');
    return id;
  }
}
