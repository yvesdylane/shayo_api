import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';

export const MAX_INT = 2_147_483_647;

/** Reads a path id stored as a PostgreSQL INTEGER. */
@Injectable()
export class ParseIdPipe implements PipeTransform<string, number> {
  transform(value: string): number {
    const id = /^\d{1,10}$/.test(value) ? Number(value) : 0;
    if (id < 1 || id > MAX_INT) throw new BadRequestException('Invalid id');
    return id;
  }
}
