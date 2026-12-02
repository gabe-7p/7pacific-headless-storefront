import type { MoneyLike } from '~/lib/money';

/** The cart totals the progress reads (a subset of the cart's `cost`). */
type CartCost = { subtotalAmount?: MoneyLike | null; totalAmount?: MoneyLike | null };

export type FreeShippingProgress = {
  /** 0–100, for the bar. */
  percent: number;
  /** What's left to reach the threshold; null once it's reached. */
  remaining: { amount: string; currencyCode: string } | null;
};

/** The threshold is in US dollars, so any other currency shows no bar. */
const THRESHOLD_CURRENCY = 'USD';

const toCents = (money: MoneyLike | null | undefined): number | null => {
  if (!money?.amount || money.currencyCode !== THRESHOLD_CURRENCY) return null;
  const value = Number.parseFloat(money.amount);
  return Number.isFinite(value) ? Math.round(value * 100) : null;
};

/**
 * How far the cart is from the free-shipping threshold, or null when it can't
 * be stated (an amount still loading, or a non-USD cart).
 *
 * It counts the lower of `subtotalAmount` (before cart-level discounts) and
 * `totalAmount` (after them, plus any estimated tax), so a discount code
 * lowers the progress and an estimated tax never raises it. The bar
 * therefore never promises free shipping that checkout wouldn't give.
 */
export const getFreeShippingProgress = (
  cost: CartCost | null | undefined,
  thresholdDollars: number
): FreeShippingProgress | null => {
  const amounts = [toCents(cost?.subtotalAmount), toCents(cost?.totalAmount)].filter(
    (cents): cents is number => cents !== null
  );
  if (amounts.length === 0 || thresholdDollars <= 0) return null;
  const cents = Math.min(...amounts);
  const thresholdCents = Math.round(thresholdDollars * 100);
  const remainingCents = thresholdCents - cents;
  return {
    percent: Math.min(100, Math.max(0, (cents / thresholdCents) * 100)),
    remaining:
      remainingCents > 0
        ? { amount: (remainingCents / 100).toFixed(2), currencyCode: THRESHOLD_CURRENCY }
        : null,
  };
};
