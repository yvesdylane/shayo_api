import { canMoveOrder } from './orderTransitions';

describe('canMoveOrder', () => {
  it('follows preparing, ready, delivered', () => {
    expect(canMoveOrder('pending', 'preparing', false)).toBe(true);
    expect(canMoveOrder('preparing', 'ready', false)).toBe(true);
    expect(canMoveOrder('ready', 'delivered', false)).toBe(true);
  });

  it('never goes back, skips cooking or revives a closed order', () => {
    expect(canMoveOrder('ready', 'preparing', false)).toBe(false);
    expect(canMoveOrder('pending', 'delivered', false)).toBe(false);
    expect(canMoveOrder('cancelled', 'preparing', false)).toBe(false);
    expect(canMoveOrder('delivered', 'cancelled', false)).toBe(false);
  });

  it('sends out deliveries only', () => {
    expect(canMoveOrder('ready', 'out_for_delivery', true)).toBe(true);
    expect(canMoveOrder('ready', 'out_for_delivery', false)).toBe(false);
  });
});
