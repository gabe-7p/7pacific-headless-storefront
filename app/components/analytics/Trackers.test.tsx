// @vitest-environment jsdom
import type { CartState } from '@shopify/hydrogen';
import { render, renderHook } from '@testing-library/react';
import { StrictMode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type {
  CartVisitorTracker as CartVisitorTrackerComponent,
  MetaPixelBridge as MetaPixelBridgeComponent,
  useCartViewed as UseCartViewed,
} from '~/components/analytics/Trackers';
import type { CartData } from '~/lib/cart';
import { buildCartState } from '~/lib/cart.fixtures';
import { NonceProvider } from '~/lib/nonce';

let state: CartState<CartData>;

vi.mock('~/lib/cart', async () =>
  (await import('~/lib/cart.fixtures')).createCartStoreMock(() => state)
);

const sdk = vi.hoisted(() => ({
  __loaded: true,
  has_opted_out_capturing: vi.fn(() => false),
  get_distinct_id: vi.fn(() => 'visitor-1'),
}));

vi.mock('posthog-js', () => ({ posthog: sdk }));

describe('MetaPixelBridge', () => {
  let addDestination: ReturnType<typeof vi.fn>;
  let MetaPixelBridge: typeof MetaPixelBridgeComponent;

  beforeEach(async () => {
    vi.resetModules();
    addDestination = vi.fn(() => () => {});
    window.Shopify = {
      analytics: { addDestination, publish: vi.fn(), getConfig: vi.fn() },
    } as never;
    ({ MetaPixelBridge } = await import('~/components/analytics/Trackers'));
  });

  afterEach(() => {
    delete (window as { Shopify?: unknown }).Shopify;
  });

  it('adds no destination when the pixel is off', () => {
    render(
      <NonceProvider value="abc">
        <MetaPixelBridge pixelId={null} />
      </NonceProvider>
    );
    expect(addDestination).not.toHaveBeenCalled();
  });

  it('adds the destination once, even under Strict Mode', () => {
    render(
      <StrictMode>
        <NonceProvider value="abc">
          <MetaPixelBridge pixelId="123" />
        </NonceProvider>
      </StrictMode>
    );
    expect(addDestination).toHaveBeenCalledTimes(1);
    expect(addDestination.mock.calls[0]?.[0]).toMatchObject({ name: 'meta-pixel' });
  });
});

describe('useCartViewed', () => {
  let publish: ReturnType<typeof vi.fn>;
  let useCartViewed: typeof UseCartViewed;

  const renderViewed = (active: boolean, options: { strict?: boolean } = {}) =>
    renderHook((props: { active: boolean }) => useCartViewed(props.active), {
      initialProps: { active },
      wrapper: options.strict ? StrictMode : undefined,
    });

  beforeEach(async () => {
    vi.resetModules();
    publish = vi.fn();
    state = buildCartState({ id: 'gid://shopify/Cart/first' });
    window.Shopify = { analytics: { publish } } as never;
    ({ useCartViewed } = await import('~/components/analytics/Trackers'));
  });

  afterEach(() => {
    delete (window as { Shopify?: unknown }).Shopify;
  });

  it('publishes nothing while inactive', () => {
    renderViewed(false);
    expect(publish).not.toHaveBeenCalled();
  });

  it('publishes once when active from the first render (a /cart visit)', () => {
    renderViewed(true);
    expect(publish).toHaveBeenCalledTimes(1);
    expect(publish.mock.calls[0]?.[0]).toBe('cart_viewed');
  });

  it('publishes once under Strict Mode', () => {
    renderViewed(true, { strict: true });
    expect(publish).toHaveBeenCalledTimes(1);
  });

  it('does not republish on a cart change while active', () => {
    const { rerender } = renderViewed(true);
    state = buildCartState({ totalQuantity: 5 });
    rerender({ active: true });
    expect(publish).toHaveBeenCalledTimes(1);
  });

  it('publishes again on each rising edge, with the latest cart', () => {
    const { rerender } = renderViewed(false);
    rerender({ active: true });
    rerender({ active: false });
    state = buildCartState({ id: 'gid://shopify/Cart/second' });
    rerender({ active: true });
    expect(publish).toHaveBeenCalledTimes(2);
    expect(publish.mock.calls[1]?.[1]).toMatchObject({ cart: { id: 'gid://shopify/Cart/second' } });
  });
});

describe('CartVisitorTracker', () => {
  let updateCart: ReturnType<typeof vi.fn>;
  let CartVisitorTracker: typeof CartVisitorTrackerComponent;

  beforeEach(async () => {
    vi.resetModules();
    sdk.has_opted_out_capturing.mockReturnValue(false);
    updateCart = vi.fn(() => Promise.resolve({}));
    Object.assign(updateCart, { isDefault: () => false });
    window.Shopify = { actions: { updateCart } } as never;
    ({ CartVisitorTracker } = await import('~/components/analytics/Trackers'));
  });

  afterEach(() => {
    delete (window as { Shopify?: unknown }).Shopify;
  });

  it('writes the distinct id onto the cart and keeps the other attributes', () => {
    state = buildCartState({ attributes: [{ key: 'gift', value: null }] });
    render(<CartVisitorTracker />);
    expect(updateCart).toHaveBeenCalledTimes(1);
    expect(updateCart).toHaveBeenCalledWith({
      attributes: [
        { key: 'gift', value: '' },
        { key: '_posthog_distinct_id', value: 'visitor-1' },
      ],
    });
  });

  it('writes nothing when the cart already carries the id', () => {
    state = buildCartState({ attributes: [{ key: '_posthog_distinct_id', value: 'visitor-1' }] });
    render(<CartVisitorTracker />);
    expect(updateCart).not.toHaveBeenCalled();
  });

  it('writes nothing while PostHog is opted out (no consent)', () => {
    sdk.has_opted_out_capturing.mockReturnValue(true);
    state = buildCartState();
    render(<CartVisitorTracker />);
    expect(updateCart).not.toHaveBeenCalled();
  });

  it('writes nothing before a cart exists', () => {
    state = buildCartState({ id: '' });
    render(<CartVisitorTracker />);
    expect(updateCart).not.toHaveBeenCalled();
  });

  it('writes once per cart, even when the write is rejected', () => {
    state = buildCartState();
    const { rerender } = render(<CartVisitorTracker />);
    state = buildCartState({ attributes: [] });
    rerender(<CartVisitorTracker />);
    expect(updateCart).toHaveBeenCalledTimes(1);
  });
});
