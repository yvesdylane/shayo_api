import { Prisma } from '@prisma/client';
import { amountToPoints, priceToPoints, promotionPoints } from './points';

const fcfa = (value: number) => new Prisma.Decimal(value);

describe('points', () => {
  it('rounds in favour of the platform', () => {
    expect(amountToPoints(fcfa(1999), 10)).toBe(199);
    expect(priceToPoints(fcfa(1991), 10)).toBe(200);
    expect(priceToPoints(fcfa(0.01), 1)).toBe(1);
  });

  it('applies percent, fixed points, minimum and cap', () => {
    expect(promotionPoints({ percent: 10 }, fcfa(1000), 1000)).toBe(100);
    expect(promotionPoints({ points: 50 }, fcfa(1000), 1000)).toBe(50);
    expect(
      promotionPoints({ percent: 50, maxPoints: 200 }, fcfa(1000), 1000),
    ).toBe(200);
    expect(
      promotionPoints({ percent: 10, minAmount: 2000 }, fcfa(1000), 1000),
    ).toBe(0);
  });
});
