/**
 * Cart copy — the drawer, the full-page cart and its line items read every
 * visible string from here.
 */
export const CART_COPY = {
  /** The drawer heading and the page `<h1>`. */
  title: 'Cart',
  /** The empty cart's CTA, to the full shop (the header's Shop). */
  emptyCartCta: 'Shop Collections',
  continueShopping: 'Continue shopping',
  /** The summary's one reassurance line, above the subtotal. */
  returnsNote: 'Free returns and exchanges',
  /**
   * The free-shipping progress line (`cart/FreeShippingProgress`). The amount
   * left renders between `before` and `after` through `Price`.
   */
  freeShipping: {
    before: "You're",
    after: 'away from free shipping',
    reached: "You've unlocked free shipping",
  },
  /** The summary region's accessible name. */
  summaryLabel: 'Summary',
  /** The applied-codes row label. */
  discountLabel: 'Discount(s)',
  /** The code input's label and placeholder. */
  discountPlaceholder: 'Discount code',
  /** A line whose product title is missing. */
  productFallback: 'Product',
} as const;
