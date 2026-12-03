import { useState } from 'react';

import { Eyebrow } from '~/components/common/Eyebrow';
import { Heading } from '~/components/common/Heading';
import { Image } from '~/components/common/Image';
import { SPEC_LINE_CLASS } from '~/components/common/SpecLine';
import { TEXT_LINK_CLASS } from '~/components/common/TextLink';
import {
  SEGMENT_CELL,
  SEGMENT_IDLE,
  SEGMENT_JOIN,
  SEGMENT_SELECTED,
} from '~/components/product/SegmentedCell';
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '~/components/ui/sheet';
import { SIZE_GUIDE_COPY, type SizeGuideData } from '~/content/size-guide';
import { cn } from '~/lib/cn';

/** Imperial first — the storefront is US-only for v1. */
const UNITS = ['in', 'cm'] as const;
type Unit = (typeof UNITS)[number];

/**
 * The underlined caps link device shared by the trigger and the drawer's CLOSE
 * — the same type tier as the SIZE label the trigger sits beside. Tailwind v4's
 * preflight no longer gives a `<button>` a pointer cursor, so it's declared here.
 */
const LINK_CLASS = cn(TEXT_LINK_CLASS, 'cursor-pointer');

/** Idle cells stay unfilled so the translucent drawer reads through them, and
    with two cells the neighbour is always the selected one, so nothing lifts. */
const UNIT_CELL = cn(SEGMENT_CELL, 'cursor-pointer px-6 py-2');

/**
 * Mono measurement cell — numbers read as spec data, not prose. It steps down
 * on mobile: at 13px the widest range (36.5 - 38.5) fills a full-bleed column
 * edge to edge, so neighbouring cells visually run together.
 */
/** The drawer's width at `sm` and up, which the diagram is served at. */
const PANEL_WIDTH = 560;

const DATA_CELL = 'py-3 text-center font-mono text-2xs text-ink sm:text-[13px]';

/**
 * The PDP size guide: an underlined SIZE GUIDE link on the SIZE label's row
 * (rendered by `ProductForm`) that opens a right-side drawer holding the
 * measurement table (imperial/metric) and the how-to-measure explainer.
 *
 * Composes `Sheet` directly — see ui-components.md → Drawers. Open state stays
 * local: the cart drawer can't be opened alongside it. The guide is the
 * product type's (`getSizeGuide` in `content/size-guide.ts`).
 */
export const SizeGuide = ({ guide }: { guide: SizeGuideData }) => {
  const [unit, setUnit] = useState<Unit>('in');
  const { title, sizeColumn, howToMeasureHeading } = SIZE_GUIDE_COPY;
  const { columns, howToMeasure, units } = guide;
  const { image } = howToMeasure;
  const columnHeads = [sizeColumn, ...columns];

  return (
    <Sheet>
      <SheetTrigger className="cursor-pointer">
        <Eyebrow as="span" className={LINK_CLASS}>
          {title}
        </Eyebrow>
      </SheetTrigger>
      {/* The one translucent surface: see ui-components.md → Drawers. */}
      <SheetContent
        side="right"
        showCloseButton={false}
        className="w-full gap-0 border-l-border-subtle bg-field/80 p-0 text-ink backdrop-blur-xs sm:w-[560px] sm:max-w-none"
      >
        <SheetHeader className="relative shrink-0 items-center border-b border-border-subtle p-0 px-5 py-4">
          <SheetTitle asChild>
            <Heading as="h2" size="none" variant="caps" className="text-xs tracking-caps">
              {title}
            </Heading>
          </SheetTitle>
          <SheetClose className="absolute top-1/2 right-5 -translate-y-1/2 cursor-pointer">
            <Eyebrow as="span" className={LINK_CLASS}>
              Close
            </Eyebrow>
          </SheetClose>
        </SheetHeader>
        <div className="min-h-0 flex-1 space-y-8 overflow-y-auto px-5 py-6">
          <div className="flex justify-center">
            {UNITS.map((key) => (
              <button
                key={key}
                type="button"
                aria-pressed={unit === key}
                onClick={() => setUnit(key)}
                className={cn(
                  UNIT_CELL,
                  SEGMENT_JOIN,
                  unit === key ? SEGMENT_SELECTED : SEGMENT_IDLE
                )}
              >
                {units[key].label}
              </button>
            ))}
          </div>
          {/* `table-fixed` keeps the measurement columns equal as the
              numbers change between units. */}
          <table className="w-full table-fixed border border-ink">
            <caption className="sr-only">
              Body measurements in {unit === 'in' ? 'inches' : 'centimetres'}
            </caption>
            <thead>
              <tr className="border-b border-border-subtle">
                {columnHeads.map((column, index) => (
                  <th
                    key={column}
                    scope="col"
                    className={cn(
                      SPEC_LINE_CLASS,
                      'py-3 font-normal text-support',
                      // The label column carries only S/M/L/XL — give the width
                      // to the measurements, which hold ranges like 36.5 - 38.5.
                      index === 0 && 'w-[19%]'
                    )}
                  >
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {units[unit].rows.map((row) => (
                <tr key={row.size}>
                  <th scope="row" className={cn(SPEC_LINE_CLASS, 'py-3 font-normal text-ink')}>
                    {row.size}
                  </th>
                  {row.values.map((value, index) => (
                    <td key={columns[index]} className={DATA_CELL}>
                      {value}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          <div>
            <Heading as="h3" size="none" variant="caps" className="text-xs tracking-caps">
              {howToMeasureHeading}
            </Heading>
            <p className="mt-3 text-xs leading-relaxed text-support">{howToMeasure.body}</p>
            <p className="mt-3 text-xs leading-relaxed text-ink">{howToMeasure.fitModel}</p>
          </div>
          {/* Fixed mode at the panel width; `data.width` (the source) tops the
              ladder. The height keeps each photo's own ratio. */}
          <Image
            data={{ url: image.src, width: image.width }}
            alt={image.alt}
            width={PANEL_WIDTH}
            height={Math.round((PANEL_WIDTH * image.height) / image.width)}
            className="w-full"
          />
          <dl className="my-2 space-y-4">
            {howToMeasure.points.map((point) => (
              <div key={point.label}>
                <Eyebrow as="dt" className="text-ink">
                  {point.label}
                </Eyebrow>
                <dd className="mt-1 text-xs leading-relaxed text-support">{point.body}</dd>
              </div>
            ))}
          </dl>
        </div>
      </SheetContent>
    </Sheet>
  );
};
