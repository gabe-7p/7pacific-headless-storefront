import { describe, expect, it } from 'vitest';

import { getFreeShippingProgress } from '~/lib/freeShipping';

const usd = (amount: string) => ({ amount, currencyCode: 'USD' });

describe('getFreeShippingProgress', () => {
  it('reports the amount left and the share of the threshold reached', () => {
    expect(
      getFreeShippingProgress({ subtotalAmount: usd('79.0'), totalAmount: usd('79.0') }, 150)
    ).toEqual({ percent: (79 / 150) * 100, remaining: usd('71.00') });
  });

  it('has nothing remaining at or past the threshold, and caps the bar at 100', () => {
    expect(getFreeShippingProgress({ subtotalAmount: usd('150.0') }, 150)).toEqual({
      percent: 100,
      remaining: null,
    });
    expect(getFreeShippingProgress({ subtotalAmount: usd('237.0') }, 150)?.percent).toBe(100);
  });

  it('counts the discounted total when a code lowers it below the subtotal', () => {
    const progress = getFreeShippingProgress(
      { subtotalAmount: usd('158.0'), totalAmount: usd('126.4') },
      150
    );
    expect(progress?.remaining).toEqual(usd('23.60'));
  });

  it('ignores an estimated tax that raises the total above the subtotal', () => {
    const progress = getFreeShippingProgress(
      { subtotalAmount: usd('140.0'), totalAmount: usd('152.6') },
      150
    );
    expect(progress?.remaining).toEqual(usd('10.00'));
  });

  it('returns null without a USD amount to measure', () => {
    expect(getFreeShippingProgress(null, 150)).toBeNull();
    expect(getFreeShippingProgress({ subtotalAmount: { amount: '79.0' } }, 150)).toBeNull();
    expect(
      getFreeShippingProgress({ subtotalAmount: { amount: '79.0', currencyCode: 'CAD' } }, 150)
    ).toBeNull();
  });
});
