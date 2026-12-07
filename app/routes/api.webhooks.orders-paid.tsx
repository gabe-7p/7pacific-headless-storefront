import {
  ANALYTICS_EVENT,
  orderCompletedProperties,
  orderVisitorId,
  type ShopifyOrder,
} from '~/lib/analytics/posthog.events';
import { posthogContext } from '~/lib/analytics/posthog.server';
import { oxygenContext } from '~/lib/oxygen';
import { stableEventUuid, verifyShopifyWebhook } from '~/lib/shopifyWebhooks.server';

import type { Route } from './+types/api.webhooks.orders-paid';

const ORDERS_PAID_TOPIC = 'orders/paid';

/**
 * Shopify's `orders/paid` webhook (POST /api/webhooks/orders-paid): the one
 * signal that a checkout became a sale, since the hosted checkout sends
 * PostHog nothing. Captures `order_completed` as the visitor whose distinct
 * id the cart carried (`VISITOR_CART_ATTRIBUTE`); an order without it (no
 * analytics consent, another sales channel) is captured without a person, so
 * revenue totals stay complete. Test orders are skipped.
 *
 * Response: 401 for an unsigned or mis-signed request, 405 for a non-POST,
 * else 200 (Shopify retries anything else).
 */
export const action = async ({ request, context }: Route.ActionArgs) => {
  if (request.method !== 'POST') return new Response(null, { status: 405 });

  const body = await request.arrayBuffer();
  const signature = request.headers.get('X-Shopify-Hmac-Sha256');
  if (!(await verifyShopifyWebhook(context.get(oxygenContext).env, body, signature))) {
    return new Response(null, { status: 401 });
  }
  if (request.headers.get('X-Shopify-Topic') !== ORDERS_PAID_TOPIC) return new Response(null);

  const order = JSON.parse(new TextDecoder().decode(body)) as ShopifyOrder;
  if (order.test) return new Response(null);

  const visitorId = orderVisitorId(order);
  context.get(posthogContext)?.capture({
    // A personless order keeps one id per order, so a redelivery still dedupes.
    distinctId: visitorId ?? order.admin_graphql_api_id,
    event: ANALYTICS_EVENT.orderCompleted,
    properties: {
      ...orderCompletedProperties(order),
      ...(visitorId ? {} : { $process_person_profile: false }),
    },
    timestamp: new Date(order.processed_at),
    uuid: await stableEventUuid(`${ANALYTICS_EVENT.orderCompleted}:${order.admin_graphql_api_id}`),
  });
  return new Response(null);
};
