# Orders in PostHog (the `orders/paid` webhook)

Checkout runs on Shopify, so the browser sends PostHog nothing after `checkout_started`.
Shopify's `orders/paid` webhook closes that gap: `routes/api.webhooks.orders-paid.tsx`
captures `order_completed` for each paid order. One setup step in Shopify and one secret
in Oxygen turn it on. Until both exist, the route rejects every request (401) and
PostHog gets no orders.

## How an order finds its visitor

1. `CartVisitorTracker` (`components/analytics/Trackers.tsx`) writes the visitor's
   PostHog distinct id onto the cart as the attribute `_posthog_distinct_id`. It does
   this only when PostHog is opted in (consent).
2. Shopify copies cart attributes onto the order. The attribute shows in Shopify admin
   under the order's additional details.
3. The webhook reads the attribute and captures `order_completed` as that visitor, so the
   order is the last step of the same person's funnel.

An order without the attribute (the visitor declined analytics, or the order came from
another channel) is captured without a person. Revenue totals stay complete, but that
order is in no person's funnel.

## The event

`order_completed` carries `revenue`, `currency`, `order_id`, `order_name`,
`discount_codes`, `total_quantity`, `source_name`, `cart_token` and `products` (ids,
titles, quantity, price). It carries no buyer details: no name, email or address. The
event time is the order's `processed_at`. Each order has one fixed event id, so a
redelivered webhook does not count the order twice. Shopify test orders (`test: true`)
are skipped.

## Set it up

1. Subscribe to the topic **Order payment** (`orders/paid`), format JSON, with the URL
   `https://7pacificapparel.com/api/webhooks/orders-paid`. Use the custom domain:
   PostHog is off on `*.myshopify.dev` hosts. Do one of these:
   - Shopify admin → **Settings → Notifications → Webhooks** → **Create webhook**. The
     signing key is on the same page.
   - Or add the subscription to the Dev Dashboard app that saves signups (it needs the
     `read_orders` scope and protected customer data access). The signing key is then
     that app's client secret.
2. Set the signing key as `PRIVATE_SHOPIFY_WEBHOOK_SECRET` in the Oxygen **Production**
   environment, then redeploy.
3. Place a real order (a 100% discount code costs nothing). In PostHog, find
   `order_completed` in Activity. If it is not there, Shopify admin shows each failed
   delivery on the webhook page: a 401 means the key and the secret do not match.

## Reports

- Add `order_completed` as the last step of the
  [product-to-checkout funnel](https://us.posthog.com/project/625541/insights/iLemIifM).
- Revenue per channel or creator: a trend of `order_completed`, sum of `revenue`, broken
  down by a person's first-touch property or by `discount_codes`.
- Shopify stays the record for money (refunds, taxes, payouts). PostHog shows which
  journey led to an order.
