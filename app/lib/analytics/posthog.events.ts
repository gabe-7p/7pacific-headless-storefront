import type { AnalyticsCart, AnalyticsEventMap } from '@shopify/hydrogen';

import type { CartData } from '~/lib/cart';
import { CREATOR_CODE_PARAM } from '~/lib/discountLinks';

/**
 * PostHog event names and payload builders in one place, so every capture
 * site sends the same fields. The commerce funnel reaches PostHog as a
 * *destination* on the Shopify analytics bus
 * (lib/analytics/posthog.client.ts): these builders map the bus payloads to
 * PostHog properties. `checkout_started` is the one browser event still
 * captured directly (a click, not a cart change); the two signup events are
 * captured server-side by routes/api.subscribe, keyed by its `list` field;
 * `order_completed` is captured server-side by routes/api.webhooks.orders-paid,
 * from Shopify's `orders/paid` webhook.
 */
export const ANALYTICS_EVENT = {
  productViewed: 'product_viewed',
  collectionViewed: 'collection_viewed',
  cartViewed: 'cart_viewed',
  productAddedToCart: 'product_added_to_cart',
  productRemovedFromCart: 'product_removed_from_cart',
  cartUpdated: 'cart_updated',
  checkoutStarted: 'checkout_started',
  newsletterSubscribed: 'newsletter_subscribed',
  waitlistJoined: 'waitlist_joined',
  creatorLinkOpened: 'creator_link_opened',
  orderCompleted: 'order_completed',
} as const;

/**
 * The super property every later event carries once a visitor arrives
 * through a creator link (`posthog.register`), so creator reports can filter
 * adds to cart and checkouts by code. The newest creator link wins.
 */
export const CREATOR_CODE_PROPERTY = 'creator_code';

const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'] as const;

/**
 * `creator_link_opened`: the landing page of a `/discount/:code` link
 * (lib/discountLinks.ts), read off its URL. Null on any other page.
 */
export const creatorLinkProperties = (location: Pick<Location, 'pathname' | 'search'>) => {
  const params = new URLSearchParams(location.search);
  const code = params.get(CREATOR_CODE_PARAM);
  if (!code) return null;
  return {
    [CREATOR_CODE_PROPERTY]: code,
    landing_path: location.pathname,
    ...Object.fromEntries(
      UTM_KEYS.flatMap((key) => (params.get(key) ? [[key, params.get(key)]] : []))
    ),
  };
};

export const productViewedProperties = (payload: AnalyticsEventMap['product_viewed']) => {
  const product = payload.products[0];
  return {
    product_id: product?.id,
    product_title: product?.title,
    variant_id: product?.variantId,
    variant_title: product?.variantTitle,
    price: product?.price?.amount,
    currency: product?.price?.currencyCode,
  };
};

export const collectionViewedProperties = (payload: AnalyticsEventMap['collection_viewed']) => ({
  collection_id: payload.collection.id,
  collection_handle: payload.collection.handle,
});

const cartProperties = (cart: AnalyticsEventMap['cart_viewed']['cart']) => ({
  cart_id: cart?.id,
  line_count: cart?.lines?.nodes?.length ?? 0,
  total_quantity: cart?.lines?.nodes?.reduce((sum, line) => sum + line.quantity, 0) ?? 0,
});

export const cartViewedProperties = (payload: AnalyticsEventMap['cart_viewed']) =>
  cartProperties(payload.cart);

export const cartUpdatedProperties = (payload: AnalyticsEventMap['cart_updated']) =>
  cartProperties(payload.cart);

/** What a `cart_updated` reports on: each line's variant and quantity, and the cost. */
const cartContents = (cart: AnalyticsCart) =>
  JSON.stringify({
    lines: (cart.lines.nodes ?? []).map((line) => [line.id, line.merchandise.id, line.quantity]),
    cost: cart.cost,
  });

/**
 * Whether a `cart_updated` changed what the cart holds or costs. The bus
 * publishes one on every cart write, so without this the attribute-only
 * write of `CartVisitorTracker` (the visitor id) would count as a second
 * update of the same cart.
 */
export const changesCartContents = ({ cart, prevCart }: AnalyticsEventMap['cart_updated']) =>
  !cart || !prevCart || cart.id !== prevCart.id || cartContents(cart) !== cartContents(prevCart);

/** `product_added_to_cart` / `product_removed_from_cart`: the line that changed. */
export const cartLineChangeProperties = (payload: AnalyticsEventMap['product_added_to_cart']) => {
  const line = payload.currentLine ?? payload.prevLine;
  const merchandise = line?.merchandise;
  return {
    product_id: merchandise?.product.id,
    product_handle: merchandise?.product.handle,
    product_title: merchandise?.product.title,
    variant_id: merchandise?.id,
    variant_title: merchandise?.title,
    quantity: payload.currentLine?.quantity ?? 0,
    previous_quantity: payload.prevLine?.quantity ?? 0,
    price: merchandise?.price?.amount,
    currency: merchandise?.price?.currencyCode,
    ...cartProperties(payload.cart),
  };
};

export const checkoutStartedProperties = (
  cart: Pick<CartData, 'totalQuantity' | 'cost'>,
  layout: string
) => ({
  cart_layout: layout,
  total_quantity: cart.totalQuantity,
  subtotal: cart.cost.subtotalAmount.amount,
  currency: cart.cost.subtotalAmount.currencyCode,
});

/**
 * The cart attribute that carries the visitor's PostHog distinct id to
 * checkout (`CartVisitorTracker`). Shopify copies cart attributes onto the
 * order, so the `orders/paid` webhook can attribute `order_completed` to the
 * visitor whose session ended at `checkout_started`. The leading underscore
 * marks it as internal: not shopper copy.
 */
export const VISITOR_CART_ATTRIBUTE = '_posthog_distinct_id';

/** The fields of Shopify's order webhook payload that `order_completed` reads. */
export type ShopifyOrder = {
  admin_graphql_api_id: string;
  name: string;
  total_price: string;
  currency: string;
  processed_at: string;
  source_name: string | null;
  cart_token: string | null;
  test: boolean;
  discount_codes: Array<{ code: string }>;
  note_attributes: Array<{ name: string; value: string | null }>;
  line_items: Array<{
    product_id: number | null;
    variant_id: number | null;
    title: string;
    variant_title: string | null;
    quantity: number;
    price: string;
  }>;
};

/** The distinct id `CartVisitorTracker` put on the cart, or undefined (no consent, or another channel). */
export const orderVisitorId = (order: Pick<ShopifyOrder, 'note_attributes'>) =>
  order.note_attributes.find(({ name }) => name === VISITOR_CART_ATTRIBUTE)?.value || undefined;

/**
 * `order_completed`: the paid order, without the buyer's details. `revenue`
 * and `currency` are the names PostHog's revenue analytics reads; product and
 * variant ids are GIDs, as on the cart events. The discount codes carry the
 * creator code of a creator link.
 */
export const orderCompletedProperties = (order: ShopifyOrder) => ({
  order_id: order.admin_graphql_api_id,
  order_name: order.name,
  revenue: Number(order.total_price),
  currency: order.currency,
  discount_codes: order.discount_codes.map(({ code }) => code),
  source_name: order.source_name,
  cart_token: order.cart_token,
  total_quantity: order.line_items.reduce((sum, line) => sum + line.quantity, 0),
  products: order.line_items.map((line) => ({
    product_id: line.product_id == null ? null : `gid://shopify/Product/${line.product_id}`,
    variant_id: line.variant_id == null ? null : `gid://shopify/ProductVariant/${line.variant_id}`,
    product_title: line.title,
    variant_title: line.variant_title,
    quantity: line.quantity,
    price: line.price,
  })),
});
