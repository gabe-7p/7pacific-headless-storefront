import { SpecLine } from '~/components/common/SpecLine';
import type { SpecCardData } from '~/lib/product/content';

/**
 * The locked field order from the guidelines — never re-sort. `fabric` is
 * deliberately not rendered (PDP condensing, Nov 2026): the metafield may still
 * carry it, it just isn't shown.
 */
const SPEC_ROWS = [
  ['Weight', 'weight'],
  ['Use', 'use'],
  ['Seams', 'seams'],
  ['Pockets', 'pockets'],
  ['Fit', 'fit'],
  ['Origin', 'origin'],
] as const satisfies ReadonlyArray<readonly [string, keyof SpecCardData]>;

/**
 * The Spec Card: the `custom.spec_card` metafield (see lib/product/content.ts).
 * Rows with no value are omitted rather than invented.
 */
export const SpecCard = ({ data }: { data: SpecCardData }) => {
  const rows = SPEC_ROWS.filter(([, key]) => data[key]);
  if (rows.length === 0) return null;
  return (
    // Compact by design: six rows sit inside the 500px buy card, so the
    // device stays a reference strip rather than dominating the card.
    <dl className="border-border-subtle divide-border-subtle my-2 divide-y border-y font-mono text-2xs">
      {rows.map(([label, key]) => (
        <div key={key} className="grid grid-cols-[4.5rem_1fr] items-baseline gap-x-3 py-1">
          <SpecLine as="dt" size="strip" className="text-support">
            {label}
          </SpecLine>
          <dd className="leading-snug text-ink">{data[key]}</dd>
        </div>
      ))}
    </dl>
  );
};
