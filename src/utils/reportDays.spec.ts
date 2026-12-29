import { countDays, fillDays } from './reportDays';

describe('report days', () => {
  it('counts both ends in Cameroon time', () => {
    const day = new Date('2026-12-01T10:00:00Z');
    expect(countDays(day, day)).toBe(1);
    expect(countDays(day, new Date('2026-12-07T10:00:00Z'))).toBe(7);
    // 23:30 UTC is already the next day in Douala
    expect(countDays(day, new Date('2026-12-01T23:30:00Z'))).toBe(2);
  });

  it('fills the days without a sale', () => {
    const sold = [{ day: '2026-12-31', orders: 2, sales: 5000 }];
    expect(
      fillDays(
        new Date('2026-12-30T12:00:00Z'),
        new Date('2027-01-01T12:00:00Z'),
        sold,
      ),
    ).toEqual([
      { day: '2026-12-30', orders: 0, sales: 0 },
      { day: '2026-12-31', orders: 2, sales: 5000 },
      { day: '2027-01-01', orders: 0, sales: 0 },
    ]);
  });
});
