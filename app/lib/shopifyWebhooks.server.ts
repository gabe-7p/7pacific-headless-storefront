/**
 * Shopify webhooks: the signature check every webhook route runs first, and a
 * stable event id for what it captures. Setup: docs/architecture.md
 * (Environment & secrets) and docs/runbooks/order-webhook.md.
 */

const encoder = new TextEncoder();

/**
 * Whether `body` is signed by Shopify: `X-Shopify-Hmac-Sha256` is the base64
 * HMAC-SHA256 of the raw body under the webhook secret. False when the secret
 * is unset, so an unconfigured environment accepts nothing.
 */
export const verifyShopifyWebhook = async (
  env: Env,
  body: ArrayBuffer,
  signature: string | null
): Promise<boolean> => {
  const secret = env.PRIVATE_SHOPIFY_WEBHOOK_SECRET;
  if (!secret) {
    console.error('PRIVATE_SHOPIFY_WEBHOOK_SECRET is not set: Shopify webhooks are rejected');
    return false;
  }
  if (!signature) return false;

  let expected: Uint8Array<ArrayBuffer>;
  try {
    expected = Uint8Array.from(atob(signature), (char) => char.charCodeAt(0));
  } catch {
    return false;
  }
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['verify']
  );
  return crypto.subtle.verify('HMAC', key, expected, body);
};

/**
 * A UUID derived from `name` (RFC 9562 version 8, from SHA-256). Shopify can
 * deliver a webhook more than once; the same event id (and timestamp) lets
 * PostHog drop the copy instead of counting the order twice.
 */
export const stableEventUuid = async (name: string): Promise<string> => {
  const bytes = new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(name)), 0, 16);
  bytes[6] = ((bytes[6] ?? 0) & 0x0f) | 0x80;
  bytes[8] = ((bytes[8] ?? 0) & 0x3f) | 0x80;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    hex.slice(12, 16),
    hex.slice(16, 20),
    hex.slice(20),
  ].join('-');
};
