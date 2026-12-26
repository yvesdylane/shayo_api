import { Prisma } from '@prisma/client';

/** Points bought with an amount. Rounded down, so none are created for free. */
export function amountToPoints(amount: Prisma.Decimal, rate: number): number {
  return amount.div(rate).floor().toNumber();
}

/** Points needed to pay a price. Rounded up, so nothing is sold below price. */
export function priceToPoints(price: Prisma.Decimal, rate: number): number {
  return price.div(rate).ceil().toNumber();
}

export interface PromotionRule {
  minAmount?: number;
  percent?: number;
  points?: number;
  maxPoints?: number;
}

/** Points that a promotion is worth for an operation of this size. */
export function promotionPoints(
  rule: PromotionRule,
  amount: Prisma.Decimal,
  basePoints: number,
): number {
  if (amount.lessThan(rule.minAmount ?? 0)) return 0;
  const fromPercent = new Prisma.Decimal(basePoints)
    .mul(rule.percent ?? 0)
    .div(100)
    .floor()
    .toNumber();
  return Math.min(fromPercent + (rule.points ?? 0), rule.maxPoints ?? Infinity);
}
