import type { SelectedOption } from '@shopify/hydrogen/storefront-api-types';

/**
 * The app's URL shapes, each built in exactly one place. Routes, the sitemap,
 * content links and the cart all go through these so a path change (or a
 * handle change in Shopify, via content/links.ts) is one edit, not a hunt
 * through template literals.
 */

/**
 * The one product-URL builder: `/products/<handle>`, plus the selected
 * options as search params so a sibling-color link or a cart line keeps the
 * shopper's size (color = separate product, so a color change is a navigation).
 * `base` is the current search: unrelated params (`?utm_source=…`) survive,
 * the selected options replace their own, and a stale Liquid-style `variant`
 * param goes.
 */
export const productUrl = (
  handle: string,
  selectedOptions?: ReadonlyArray<Pick<SelectedOption, 'name' | 'value'>>,
  base?: URLSearchParams
): string => {
  const params = new URLSearchParams(base);
  params.delete('variant');
  selectedOptions?.forEach((option) => params.set(option.name, option.value));
  const query = params.toString();
  return `/products/${handle}${query ? `?${query}` : ''}`;
};

/** `/collections/<handle>` — a collection page. */
export const collectionUrl = (handle: string): string => `/collections/${handle}`;

/** The handle of a `collectionUrl` path (`/collections/<handle>`, nothing after), else null. */
export const collectionHandleFromPath = (path: string): string | null =>
  /^\/collections\/([^/?#]+)\/?$/.exec(path)?.[1] ?? null;

/** `/pages/<handle>` — a Shopify page (or a route that shadows one, like our-story). */
export const pageUrl = (handle: string): string => `/pages/${handle}`;

/** `/journal` (the index) or `/journal/<handle>` (an article). */
export const journalUrl = (articleHandle?: string): string =>
  articleHandle ? `/journal/${articleHandle}` : '/journal';

/** `/cart` — the full-page cart (the drawer is the primary surface). */
export const cartUrl = (): string => '/cart';

/** `/drops/<handle>` — a campaign drop page (an app route, not a Shopify resource). */
export const dropUrl = (handle: string): string => `/drops/${handle}`;

/**
 * `/discount/<code>` — a creator discount link (lib/discountLinks.ts). The
 * empty code gives the `/discount/` prefix.
 */
export const discountUrl = (code: string): string => `/discount/${encodeURIComponent(code)}`;

/** `/athletes/<handle>` — an athlete-signing page. */
export const athleteUrl = (handle: string): string => `/athletes/${handle}`;

/**
 * `/athlete-cards/<folder>/<file>` — a 3D trading-card asset, served from
 * `public/athlete-cards/` while the card is an MVP. Moving the assets to
 * Shopify Files is a change to this one function (public/athlete-cards/README.md).
 */
export const athleteCardAssetUrl = (folder: string, file: string): string =>
  `/athlete-cards/${folder}/${file}`;

/**
 * Shopify's hosted account portal. It lives on the myshopify domain (which
 * survives the custom-domain cutover), not ours: guest checkout means there
 * is no local /account route.
 */
export const accountUrl = (publicStoreDomain: string): string =>
  `https://${publicStoreDomain}/account`;

/** An Instagram profile, from the bare username (no `@`). */
export const instagramProfileUrl = (handle: string): string =>
  `https://www.instagram.com/${handle}/`;

/** An Instagram post, from the shortcode in its `/p/<id>/` URL. */
export const instagramPostUrl = (id: string): string => `https://www.instagram.com/p/${id}/`;

/**
 * A YouTube watch URL, optionally starting `startSeconds` in.
 */
export const youtubeWatchUrl = (videoId: string, startSeconds?: number): string =>
  `https://www.youtube.com/watch?v=${videoId}${startSeconds ? `&t=${startSeconds}s` : ''}`;

/**
 * Shopify menu items carry absolute URLs on the store's domains; strip those
 * to a path so they route client-side. External URLs pass through untouched.
 */
export const toInternalPath = (
  itemUrl: string,
  { publicStoreDomain, primaryDomainUrl }: { publicStoreDomain: string; primaryDomainUrl: string }
) =>
  itemUrl.includes('myshopify.com') ||
  itemUrl.includes(publicStoreDomain) ||
  itemUrl.includes(primaryDomainUrl)
    ? new URL(itemUrl).pathname
    : itemUrl;
