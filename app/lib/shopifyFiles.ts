/**
 * The one way to reference media on Shopify Files — every asset URL is built
 * here from the filename or media id Files shows, never pasted, so the CDN
 * roots live in one place (the two constants below).
 *
 * Videos: Files assigns a 32-char media id and transcodes the upload into
 * renditions (`HD-720p-4.5Mbps-…` — copy the string between the id and
 * `.mp4` from the rendition URL). 720p is the default for background loops,
 * 1080p for full-bleed slots. Files also renders a first-frame thumbnail for
 * every video under the same id.
 */

/** The store's Files bucket on Shopify's CDN. */
const FILES_CDN = 'https://cdn.shopify.com/s/files/1/0686/3988/3581/files';
const VIDEO_CDN = 'https://cdn.shopify.com/videos/c';

/** Shopify's image CDN: the host `common/Image` may resize through URL params. */
const CDN_HOST = new URL(FILES_CDN).hostname;

/** Whether a URL is served by Shopify's image CDN (false for anything unparseable). */
export const isShopifyCdnUrl = (url: string): boolean => {
  try {
    const { hostname } = new URL(url);
    return hostname === CDN_HOST || hostname.endsWith(`.${CDN_HOST}`);
  } catch {
    return false;
  }
};

type ImageParams = {
  /** The `v=` cache-buster Files appends to the asset's URL. */
  v?: number;
};

const query = (params?: ImageParams) => (params?.v ? `?v=${params.v}` : '');

/** An image uploaded to Shopify Files, by the filename Files shows. */
export const shopifyImage = (filename: string, params?: ImageParams) =>
  `${FILES_CDN}/${filename}${query(params)}`;

/**
 * A Files image cut to a fixed-size card on the CDN: `region` is the window,
 * in source pixels, scaled to `width`×`height` (keep the two ratios equal).
 * For share images (og:image), where scrapers crop a tall photo blindly;
 * on-page images go through `common/Image` instead.
 */
export const shopifyImageCard = (
  filename: string,
  {
    v,
    region,
    width,
    height,
  }: ImageParams & {
    region: { left: number; top: number; width: number; height: number };
    width: number;
    height: number;
  }
) => {
  const params = new URLSearchParams({
    ...(v ? { v: String(v) } : {}),
    crop: 'region',
    crop_left: String(region.left),
    crop_top: String(region.top),
    crop_width: String(region.width),
    crop_height: String(region.height),
    width: String(width),
    height: String(height),
  });
  return `${FILES_CDN}/${filename}?${params}`;
};

/** The link-preview card size every app renders full width (Facebook, Instagram, iMessage, X, Slack). */
const SHARE_CARD = { width: 1200, height: 630 } as const;

/**
 * A Files image as a share image (og:image): fitted whole inside the
 * 1200×630 card on the CDN, the rest filled with `padColor` (hex, no `#`).
 * For tall art, where a scraper's centre crop would cut off a full-body
 * figure's head and feet. Black matches the athlete art's own ground.
 */
export const shareCardImage = (image: FilesImage, padColor = '000000') => {
  const url = new URL(image.src);
  url.searchParams.set('width', String(SHARE_CARD.width));
  url.searchParams.set('height', String(SHARE_CARD.height));
  url.searchParams.set('pad_color', padColor);
  return { url: url.href, ...SHARE_CARD, alt: image.alt };
};

/** A transcoded rendition of a Files video. */
export const shopifyVideo = (id: string, rendition: string) =>
  `${VIDEO_CDN}/vp/${id}/${id}.${rendition}.mp4`;

/** The first-frame thumbnail Files renders for a video. */
export const shopifyVideoThumbnail = (id: string, params?: ImageParams) =>
  `${FILES_CDN}/preview_images/${id}.thumbnail.0000000000.jpg${query(params)}`;

/** A custom poster uploaded for a video. */
export const shopifyVideoPoster = (filename: string, params?: ImageParams) =>
  `${FILES_CDN}/preview_images/${filename}${query(params)}`;

/**
 * The shapes content files hold for Files media, so every surface that
 * renders one (`common/Image`, `common/ContentMedia`) takes the same thing.
 * `width`/`height` are the asset's intrinsic size (what `Image` crops and
 * reserves space from).
 */
export type FilesImage = { src: string; width: number; height: number; alt: string };

export type FilesVideo = { src: string; poster?: string; label?: string };

/** A slot that holds either: discriminated by `kind`. */
export type ContentMedia = ({ kind: 'image' } & FilesImage) | ({ kind: 'video' } & FilesVideo);

/**
 * A `FilesImage` from the filename Files shows. `width`/`height` are the
 * intrinsic size, read off the file. `common/Image` picks the served size, so
 * the URL carries no `width` query.
 */
export const filesImage = (
  filename: string,
  { v, width, height, alt }: { v?: number; width: number; height: number; alt: string }
): FilesImage => ({ src: shopifyImage(filename, { v }), width, height, alt });
