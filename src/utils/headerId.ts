import type { Request } from 'express';
import { ParseIdPipe } from '../pipes/parseIdPipe';

/** Reads an optional numeric id from a request header. */
export function headerId(request: Request, name: string): number | undefined {
  const value = request.headers[name];
  return typeof value === 'string'
    ? new ParseIdPipe().transform(value)
    : undefined;
}
