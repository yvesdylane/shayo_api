const DAY_MS = 24 * 60 * 60 * 1000;

export function inDays(days: number): Date {
  return new Date(Date.now() + days * DAY_MS);
}
