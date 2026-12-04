import { SpecLine } from '~/components/common/SpecLine';
import { LINE_DELAYS, WipeLine } from '~/components/common/TitleWipe';
import { getSizeMeasurements, type SizeGuideData } from '~/content/size-guide';

/**
 * The selected size's body measurements under the PDP size bar, one row per
 * size-guide column (the joggers: Waist / Hip / Inseam). Each row wipes in
 * (`WipeLine`), one after another, on load and on every size change: the rows
 * are keyed on the size, so a new size remounts them and replays the wipe.
 *
 * The block keeps its height across sizes (every guide has three columns), so
 * switching sizes doesn't move the buy box below it.
 */
export const SizeMeasurements = ({ guide, size }: { guide: SizeGuideData; size: string }) => {
  const measurements = getSizeMeasurements(guide, size);
  if (measurements.length === 0) return null;

  // The live region stays mounted, so screen readers announce the new rows;
  // only the keyed wrapper inside it remounts.
  return (
    <div aria-live="polite" className="mt-3 font-mono text-2xs leading-5 tabular-nums">
      <div key={size}>
        {measurements.map(({ label, value }, index) => (
          <WipeLine key={label} className={LINE_DELAYS[Math.min(index, LINE_DELAYS.length - 1)]}>
            <span className="inline-flex gap-3">
              {/* The Spec Card's label column, so the two read as one system. */}
              <SpecLine as="span" size="strip" className="w-18 text-support">
                {label}
              </SpecLine>
              <span className="text-ink">{value}</span>
            </span>
          </WipeLine>
        ))}
      </div>
    </div>
  );
};
