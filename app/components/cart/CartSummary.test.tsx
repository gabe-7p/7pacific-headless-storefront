// @vitest-environment jsdom
import { type CartState, createEmptyCartErrors, createEmptyErrorGroup } from '@shopify/hydrogen';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { CartSummary } from '~/components/cart/CartSummary';
import { CART_COPY } from '~/content/cart';
import type { CartData } from '~/lib/cart';
import { buildCartCost, buildCartState, buildPending } from '~/lib/cart.fixtures';

let state: CartState<CartData>;

vi.mock('~/lib/cart', async () =>
  (await import('~/lib/cart.fixtures')).createCartStoreMock(() => state)
);

vi.mock('@posthog/react', () => ({ usePostHog: () => ({ capture: vi.fn() }) }));

const CHECKOUT_URL = 'https://checkout.example/c/abc?key=123';

const cartState = (
  data: Partial<CartData> = {},
  overrides: Partial<CartState<CartData>> = {}
): CartState<CartData> =>
  buildCartState(
    {
      checkoutUrl: CHECKOUT_URL,
      totalQuantity: 2,
      cost: buildCartCost('158.0'),
      ...data,
    },
    overrides
  );

const renderSummary = (layout: 'page' | 'aside') =>
  render(
    <MemoryRouter>
      <CartSummary layout={layout} />
    </MemoryRouter>
  );

afterEach(cleanup);

describe('CartSummary', () => {
  it('renders the subtotal in cart format and the Checkout CTA at the checkout URL', () => {
    state = cartState();
    renderSummary('aside');
    expect(screen.getByText('Subtotal')).toBeTruthy();
    expect(screen.getByText('$158.00')).toBeTruthy();
    expect(screen.getByRole('link', { name: /checkout/i }).getAttribute('href')).toBe(CHECKOUT_URL);
  });

  it('states free returns and exchanges above the subtotal, in place of the checkout disclaimer', () => {
    state = cartState();
    renderSummary('aside');
    const note = screen.getByText(CART_COPY.returnsNote);
    const subtotal = screen.getByText('Subtotal');
    expect(note.compareDocumentPosition(subtotal) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.queryByText(/calculated at checkout/i)).toBeNull();
  });

  it('names the summary region', () => {
    state = cartState();
    renderSummary('aside');
    expect(screen.getByRole('region', { name: 'Summary' })).toBeTruthy();
  });

  it('renders the discount error as an alert line', () => {
    const errors = createEmptyCartErrors();
    errors.discountCodes.set('NOPE', {
      ...createEmptyErrorGroup(),
      userErrors: [{ code: null, message: 'Code is not valid.' }],
    });
    state = cartState({}, { errors });
    renderSummary('page');
    expect(screen.getByRole('alert').textContent).toBe('Code is not valid.');
  });

  it('renders an unknown code, which arrives as a warning, as an alert line', () => {
    const errors = createEmptyCartErrors();
    errors.discountCodes.set('NOPE', {
      ...createEmptyErrorGroup(),
      warnings: [{ code: 'DISCOUNT_NOT_FOUND', message: 'Enter a valid discount code' }],
    });
    state = cartState({}, { errors });
    renderSummary('page');
    expect(screen.getByRole('alert').textContent).toBe('Enter a valid discount code');
  });

  describe('after a rejected code', () => {
    const discountCodes = [
      { code: 'NOPE', applicable: false },
      { code: 'TEAM10', applicable: true },
    ];
    const updateCart = Object.assign(
      vi.fn(() => Promise.resolve({})),
      {
        isDefault: vi.fn(() => false),
      }
    );

    const applyCode = (code: string) => {
      fireEvent.change(screen.getByRole('textbox', { name: 'Discount code' }), {
        target: { value: code },
      });
      fireEvent.click(screen.getByRole('button', { name: 'Apply' }));
    };

    beforeEach(() => {
      updateCart.mockClear();
      updateCart.isDefault.mockReturnValue(false);
      window.Shopify = { actions: { updateCart } } as never;
      state = cartState({ discountCodes });
      renderSummary('page');
    });

    afterEach(() => {
      delete (window as { Shopify?: unknown }).Shopify;
    });

    it('leaves it out of a later apply', () => {
      applyCode(' SUMMER ');
      expect(updateCart).toHaveBeenCalledWith({ discountCodes: ['TEAM10', 'SUMMER'] });
    });

    it('leaves it out of a later remove', () => {
      fireEvent.click(screen.getByRole('button', { name: 'Remove discount TEAM10' }));
      expect(updateCart).toHaveBeenCalledWith({ discountCodes: [] });
    });

    it('sends nothing for an empty submit', () => {
      applyCode('   ');
      expect(updateCart).not.toHaveBeenCalled();
    });

    it('leaves the submit to the form until the store owns updateCart', () => {
      updateCart.isDefault.mockReturnValue(true);
      applyCode('SUMMER');
      expect(updateCart).not.toHaveBeenCalled();
    });

    it('leaves the submit to the form while the cart is still loading', () => {
      cleanup();
      state = { ...state, loading: true };
      renderSummary('page');
      applyCode('SUMMER');
      expect(updateCart).not.toHaveBeenCalled();
    });
  });

  it('renders no Checkout CTA without a checkout URL', () => {
    state = cartState({ checkoutUrl: '' });
    renderSummary('aside');
    expect(screen.queryByRole('link', { name: /checkout/i })).toBeNull();
  });

  it('shows the discount form on the cart page only', () => {
    state = cartState();
    renderSummary('page');
    expect(screen.getByRole('textbox', { name: 'Discount code' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Apply' })).toBeTruthy();
    cleanup();
    renderSummary('aside');
    expect(screen.queryByRole('textbox', { name: 'Discount code' })).toBeNull();
  });

  it('lists each applicable discount code with its remove control', () => {
    state = cartState({
      discountCodes: [
        { code: 'TEAM10', applicable: true },
        { code: 'EXPIRED', applicable: false },
      ],
    });
    renderSummary('page');
    expect(screen.getByText('TEAM10')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Remove discount TEAM10' })).toBeTruthy();
    expect(screen.queryByText('EXPIRED')).toBeNull();
  });

  it('reads the subtotal as pending while a line change is in flight', () => {
    state = cartState(
      {},
      {
        pending: buildPending({ lines: new Set(['gid://shopify/CartLine/1']) }),
      }
    );
    renderSummary('aside');
    const subtotal = screen.getByText('$158.00').parentElement;
    expect(subtotal?.className).toContain('opacity-50');
    expect(subtotal?.parentElement?.getAttribute('aria-busy')).toBe('true');
  });

  it('shows the subtotal at full strength when nothing is in flight', () => {
    state = cartState();
    renderSummary('aside');
    const subtotal = screen.getByText('$158.00').parentElement;
    expect(subtotal?.className).not.toContain('opacity-50');
    expect(subtotal?.parentElement?.getAttribute('aria-busy')).toBe('false');
  });
});
