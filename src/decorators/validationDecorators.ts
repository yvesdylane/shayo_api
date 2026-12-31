import { applyDecorators } from '@nestjs/common';
import { Transform } from 'class-transformer';
import {
  IsInt,
  IsNumber,
  IsUrl,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateIf,
  ValidationOptions,
} from 'class-validator';
import { MAX_INT } from '../pipes/parseIdPipe';

/** The field may be left out, but unlike IsOptional it may not be null. */
export const IsOmittable = () =>
  ValidateIf((_, value: unknown) => value !== undefined);

export const IsId = (options?: ValidationOptions) =>
  applyDecorators(IsInt(options), Min(1, options), Max(MAX_INT, options));

/** An amount of FCFA that fits in a DECIMAL(10, 2) column. */
export const IsMoney = (min = 0) =>
  applyDecorators(
    IsNumber({ maxDecimalPlaces: 2 }),
    Min(min),
    Max(99_999_999.99),
  );

/** A number of points, capped so that sums still fit in an INTEGER column. */
export const IsPoints = () => applyDecorators(IsInt(), Min(1), Max(10_000_000));

export const IsPhone = () =>
  Matches(/^\+?[0-9]{6,15}$/, {
    message:
      'Phone must be a valid phone number (6-15 digits, optional + prefix)',
  });

/** Encrypted only: the pictures are loaded by the phones of customers. */
export const IsImageUrl = () =>
  applyDecorators(
    IsUrl({ protocols: ['https'], require_protocol: true }),
    MaxLength(255),
  );

/** Emails are compared in lower case, so one address gives one account. */
export const Lowercase = () =>
  Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.toLowerCase() : value,
  );

/**
 * The id that a mobile money operator gives to a transfer. Kept in upper case,
 * so one transfer cannot be submitted again in another case.
 */
export const IsTransactionId = () =>
  applyDecorators(
    Transform(({ value }: { value: unknown }) =>
      typeof value === 'string' ? value.toUpperCase() : value,
    ),
    Matches(/^[A-Z0-9._-]{4,100}$/, { message: 'Invalid transaction id' }),
  );

/** Query strings carry "true" and "false" as text. */
export const QueryBoolean = () =>
  Transform(({ value }: { value: unknown }) =>
    value === 'true' ? true : value === 'false' ? false : value,
  );
