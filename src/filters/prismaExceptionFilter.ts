import { ArgumentsHost, Catch, HttpStatus, Logger } from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';
import { Prisma } from '@prisma/client';
import type { Response } from 'express';

const KNOWN_ERRORS: Record<string, { status: HttpStatus; message: string }> = {
  P2002: {
    status: HttpStatus.CONFLICT,
    message: 'A record with these details already exists',
  },
  P2003: {
    status: HttpStatus.CONFLICT,
    message: 'This record is linked to other records',
  },
  P2025: { status: HttpStatus.NOT_FOUND, message: 'Record not found' },
  P2034: {
    status: HttpStatus.CONFLICT,
    message: 'The record was changed by another request, try again',
  },
};

/** Turns database errors into clean responses without exposing the query. */
@Catch(Prisma.PrismaClientKnownRequestError)
export class PrismaExceptionFilter extends BaseExceptionFilter {
  private readonly logger = new Logger(PrismaExceptionFilter.name);

  catch(error: Prisma.PrismaClientKnownRequestError, host: ArgumentsHost) {
    const known = KNOWN_ERRORS[error.code];
    if (!known) return super.catch(error, host);

    this.logger.warn(`${error.code} on ${error.meta?.modelName as string}`);
    host
      .switchToHttp()
      .getResponse<Response>()
      .status(known.status)
      .json({ statusCode: known.status, message: known.message });
  }
}
