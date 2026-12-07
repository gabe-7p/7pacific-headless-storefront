import { createHmac } from 'node:crypto';

import { RouterContextProvider } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ANALYTICS_EVENT, type ShopifyOrder } from '~/lib/analytics/posthog.events';
import { posthogContext, type PostHogServerClient } from '~/lib/analytics/posthog.server';
import { type OxygenBindings, oxygenContext } from '~/lib/oxygen';
import { action } from '~/routes/api.webhooks.orders-paid';

const SECRET = 'webhook-secret';
const capture = vi.fn();

const contextWith = (env: Partial<Env>) => {
  const context = new RouterContextProvider();
  context.set(posthogContext, { capture } as unknown as PostHogServerClient);
  context.set(oxygenContext, {
    env: { PUBLIC_STORE_DOMAIN: 'test.myshopify.com', ...env },
  } as OxygenBindings);
  return context;
};
const context = contextWith({ PRIVATE_SHOPIFY_WEBHOOK_SECRET: SECRET });

const buildOrder = (overrides: Partial<ShopifyOrder> = {}): ShopifyOrder => ({
  id: 1001,
  admin_graphql_api_id: 'gid://shopify/Order/1001',
  name: '#1001',
  total_price: '158.00',
  currency: 'USD',
  processed_at: '2026-12-01T10:00:00-08:00',
  source_name: 'web',
  cart_token: 'abc',
  test: false,
  discount_codes: [{ code: 'CAM10' }],
  note_attributes: [{ name: '_posthog_distinct_id', value: 'visitor-1' }],
  line_items: [
    {
      product_id: 7,
      variant_id: 42,
      title: 'Quarter-Zip',
      variant_title: 'M',
      quantity: 2,
      price: '79.00',
    },
  ],
  ...overrides,
});

const post = (
  body: string,
  {
    topic = 'orders/paid',
    signature = createHmac('sha256', SECRET).update(body).digest('base64'),
  } = {}
) =>
  new Request('http://localhost/api/webhooks/orders-paid', {
    method: 'POST',
    headers: { 'X-Shopify-Topic': topic, 'X-Shopify-Hmac-Sha256': signature },
    body,
  });

const call = (request: Request, routerContext = context) =>
  action({
    request,
    context: routerContext,
    params: {},
    url: new URL(request.url),
    pattern: '/api/webhooks/orders-paid',
  });

beforeEach(() => capture.mockClear());

describe('POST /api/webhooks/orders-paid', () => {
  it('captures order_completed as the visitor the cart named', async () => {
    const response = await call(post(JSON.stringify(buildOrder())));
    expect(response.status).toBe(200);
    expect(capture).toHaveBeenCalledTimes(1);
    expect(capture.mock.calls[0]?.[0]).toEqual({
      distinctId: 'visitor-1',
      event: ANALYTICS_EVENT.orderCompleted,
      properties: {
        order_id: 'gid://shopify/Order/1001',
        order_name: '#1001',
        revenue: 158,
        currency: 'USD',
        discount_codes: ['CAM10'],
        source_name: 'web',
        cart_token: 'abc',
        total_quantity: 2,
        products: [
          {
            product_id: 'gid://shopify/Product/7',
            variant_id: 'gid://shopify/ProductVariant/42',
            product_title: 'Quarter-Zip',
            variant_title: 'M',
            quantity: 2,
            price: '79.00',
          },
        ],
      },
      timestamp: new Date('2026-12-01T18:00:00Z'),
      uuid: expect.stringMatching(
        /^[0-9a-f]{8}-[0-9a-f]{4}-8[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
      ),
    });
  });

  it('gives a redelivered order the same event id', async () => {
    const body = JSON.stringify(buildOrder());
    await call(post(body));
    await call(post(body));
    const [first, second] = capture.mock.calls.map(([message]) => message as { uuid: string });
    expect(first?.uuid).toBe(second?.uuid);
  });

  it('captures an order without a visitor id once per order, without a person', async () => {
    await call(post(JSON.stringify(buildOrder({ note_attributes: [] }))));
    expect(capture.mock.calls[0]?.[0]).toMatchObject({
      distinctId: 'gid://shopify/Order/1001',
      properties: { $process_person_profile: false, revenue: 158 },
    });
  });

  it('rejects a request with a wrong signature', async () => {
    const response = await call(post(JSON.stringify(buildOrder()), { signature: 'bm9wZQ==' }));
    expect(response.status).toBe(401);
    expect(capture).not.toHaveBeenCalled();
  });

  it('rejects every request while the secret is unset', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const response = await call(post(JSON.stringify(buildOrder())), contextWith({}));
    expect(response.status).toBe(401);
    expect(capture).not.toHaveBeenCalled();
  });

  it('acknowledges another topic without capturing', async () => {
    const response = await call(post(JSON.stringify(buildOrder()), { topic: 'orders/create' }));
    expect(response.status).toBe(200);
    expect(capture).not.toHaveBeenCalled();
  });

  it('skips a test order', async () => {
    const response = await call(post(JSON.stringify(buildOrder({ test: true }))));
    expect(response.status).toBe(200);
    expect(capture).not.toHaveBeenCalled();
  });

  it('refuses anything but POST', async () => {
    const response = await call(
      new Request('http://localhost/api/webhooks/orders-paid', { method: 'PUT' })
    );
    expect(response.status).toBe(405);
  });
});
