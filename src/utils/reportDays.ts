import type { DailySalesDto } from '../dto/reportResponseDto';

/** Cameroon has one time zone, and no summer time. */
export const REPORT_TIME_ZONE = 'Africa/Douala';
export const MAX_REPORT_DAYS = 366;

const DAY_MS = 24 * 60 * 60 * 1000;
const UTC_OFFSET_MS = 60 * 60 * 1000;

const localDay = (date: Date) =>
  Math.floor((date.getTime() + UTC_OFFSET_MS) / DAY_MS);

export function countDays(from: Date, to: Date): number {
  return localDay(to) - localDay(from) + 1;
}

/** Adds the days without a sale, so that a chart has no holes. */
export function fillDays(
  from: Date,
  to: Date,
  sold: DailySalesDto[],
): DailySalesDto[] {
  const byDay = new Map(sold.map((row) => [row.day, row]));
  const first = localDay(from);
  return Array.from({ length: countDays(from, to) }, (_, index) => {
    const day = new Date((first + index) * DAY_MS).toISOString().slice(0, 10);
    return byDay.get(day) ?? { day, orders: 0, sales: 0 };
  });
}
