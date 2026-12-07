import { describe, expect, it } from 'vitest';

import {
  filesImage,
  isShopifyCdnUrl,
  shareCardImage,
  shopifyImage,
  shopifyImageCard,
} from '~/lib/shopifyFiles';

describe('isShopifyCdnUrl', () => {
  it('accepts the CDN host, its subdomains and the URLs the Files helpers build', () => {
    expect(isShopifyCdnUrl('https://cdn.shopify.com/files/shorts.jpg')).toBe(true);
    expect(isShopifyCdnUrl('https://eu.cdn.shopify.com/files/shorts.jpg')).toBe(true);
    expect(isShopifyCdnUrl(shopifyImage('shorts.jpg'))).toBe(true);
  });

  it('rejects other hosts, lookalikes and anything unparseable', () => {
    expect(isShopifyCdnUrl('https://mock.shop/files/shorts.jpg')).toBe(false);
    expect(isShopifyCdnUrl('https://notcdn.shopify.com.evil.test/a.jpg')).toBe(false);
    expect(isShopifyCdnUrl('/relative/a.jpg')).toBe(false);
  });
});

describe('shopifyImageCard', () => {
  it('cuts the region and scales it to the card on the CDN', () => {
    const url = new URL(
      shopifyImageCard('gym.jpg', {
        v: 7,
        region: { left: 0, top: 750, width: 3968, height: 2083 },
        width: 1200,
        height: 630,
      })
    );
    expect(isShopifyCdnUrl(url.href)).toBe(true);
    expect(url.pathname.endsWith('/files/gym.jpg')).toBe(true);
    expect(Object.fromEntries(url.searchParams)).toEqual({
      v: '7',
      crop: 'region',
      crop_left: '0',
      crop_top: '750',
      crop_width: '3968',
      crop_height: '2083',
      width: '1200',
      height: '630',
    });
  });
});

describe('shareCardImage', () => {
  it('fits the whole image into the 1200×630 card, padded, keeping the cache-buster', () => {
    const share = shareCardImage(
      filesImage('cam.webp', { v: 9, width: 1440, height: 2016, alt: 'Cam mid-jump' })
    );
    expect(share).toMatchObject({ width: 1200, height: 630, alt: 'Cam mid-jump' });
    const url = new URL(share.url);
    expect(url.pathname.endsWith('/files/cam.webp')).toBe(true);
    expect(Object.fromEntries(url.searchParams)).toEqual({
      v: '9',
      width: '1200',
      height: '630',
      pad_color: '000000',
    });
    expect(url.searchParams.has('crop')).toBe(false);
  });
});
