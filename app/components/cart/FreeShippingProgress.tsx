import { Price } from '~/components/common/Price';
import { BRAND } from '~/content/brand';
import { CART_COPY } from '~/content/cart';
import { useCart } from '~/lib/cart';
import { cn } from '~/lib/cn';
import { getFreeShippingProgress } from '~/lib/freeShipping';

/**
 * The free-shipping progress line at the top of the cart: one line of support
 * copy over an 8px bar drawn to scale against `BRAND.shipping.threshold`. It
 * stays quiet on purpose (ink on a subtle track, no Ember: the checkout
 * button is the cart's one Ember moment). The empty cart doesn't render it.
 *
 * The bar is a native `<progress>` (the inline-style ban rules out a width,
 * and the element brings the progressbar role and value for free), restyled
 * through its vendor pseudo-elements.
 */
export const FreeShippingProgress = ({ className }: { className?: string }) => {
  const cost = useCart((state) => state.data.cost);
  // Totals settle after `/api/cart` answers; dim while they're in flight, as
  // the subtotal does.
  const pending = useCart(
    (state) => state.pending.lines.size > 0 || state.pending.discountCodes.size > 0
  );
  const progress = getFreeShippingProgress(cost, BRAND.shipping.threshold);
  if (!progress) return null;

  const { remaining } = progress;
  return (
    <div className={cn('transition-opacity', pending && 'opacity-50', className)}>
      <p id="free-shipping-progress" className="text-sm text-support" aria-live="polite">
        {remaining ? (
          <>
            {CART_COPY.freeShipping.before}{' '}
            <Price data={remaining} variant="compact" className="font-mono text-ink" />{' '}
            {CART_COPY.freeShipping.after}
          </>
        ) : (
          CART_COPY.freeShipping.reached
        )}
      </p>
      <progress
        aria-labelledby="free-shipping-progress"
        max={100}
        value={Math.round(progress.percent)}
        className={cn(
          'mt-2 block h-2 w-full appearance-none overflow-hidden rounded-brand bg-border-subtle',
          '[&::-webkit-progress-bar]:bg-border-subtle',
          '[&::-webkit-progress-value]:bg-ink [&::-webkit-progress-value]:transition-[width] [&::-webkit-progress-value]:duration-500 [&::-webkit-progress-value]:ease-(--ease-brand) motion-reduce:[&::-webkit-progress-value]:transition-none',
          '[&::-moz-progress-bar]:bg-ink'
        )}
      />
    </div>
  );
};
