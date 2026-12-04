/**
 * The PDP size guides — one per product type, each a measurement table and a
 * "how to measure" explainer (rendered by `components/product/SizeGuide`).
 *
 * The numbers are body, not garment, measurements: what to measure on yourself
 * to pick a size. The scale is set on our fit model (an L in every piece) and
 * checked against the factory tech packs (Designable for the tee and shorts,
 * Harry's 7P-3002 / 7P-8002 for the quarter-zip and joggers). The two
 * exceptions are garment lengths, stated as the garment measures: the joggers'
 * and the shorts' inseams.
 *
 * A product finds its guide through its Shopify product type
 * (`SIZE_GUIDE_BY_PRODUCT_TYPE`); a type with no entry shows no size guide.
 */

import { type FilesImage, filesImage } from '~/lib/shopifyFiles';

type SizeRow = {
  /** Short size label, matching the PDP selector's cells (S/M/L/XL). */
  size: string;
  /** One value per measurement column, in `columns` order, already formatted. */
  values: ReadonlyArray<string>;
};

type MeasurePoint = {
  /** Body point, rendered as a caps label (ALL CAPS via CSS). */
  label: string;
  body: string;
};

export type SizeGuideData = {
  /** Table column heads after the size column, in render order. */
  columns: ReadonlyArray<string>;
  units: Record<'in' | 'cm', { label: string; rows: ReadonlyArray<SizeRow> }>;
  howToMeasure: {
    body: string;
    /** Who the scale was set on, rendered under the explainer. */
    fitModel: string;
    /**
     * The measuring diagram. The leader lines and their labels are baked into
     * the asset (Figma: Website → "Size Guide Photo — <product>"), so nothing
     * draws them in code; a photo without them would silently drop the labels.
     */
    image: FilesImage;
    points: ReadonlyArray<MeasurePoint>;
  };
};

/** Copy every guide shares. */
export const SIZE_GUIDE_COPY = {
  /** Drawer heading. Deliberately ungendered: the range is one line. */
  title: 'Size Guide',
  sizeColumn: 'Size',
  units: { in: 'In', cm: 'Cm' },
  howToMeasureHeading: 'How to measure',
} as const;

/**
 * Every explainer's text, naming the measurements that guide asks for (in the
 * order its points list them below).
 */
const howToBody = (measurements: string) =>
  `To find your size, use a tape measure to measure your ${measurements}. There are details below on how to get each of the measurements. Then, use the size guide to find your size. Take note of the fit comments we have as well to ensure you want that fit. For example, an athletic fit will fit tighter than a relaxed fit.`;

const POINT = {
  chest: {
    label: 'Chest',
    body: 'Arms relaxed at your sides, measure around the fullest part of your chest, just under your armpits and across your shoulder blades.',
  },
  waist: {
    label: 'Waist',
    body: 'Measure around your natural waist, the narrowest part of your torso, usually just above your belly button.',
  },
  /** Bottoms sit lower than the natural waist, so they measure where the waistband sits. */
  waistband: {
    label: 'Waist',
    body: 'Measure around your waist where the waistband sits, level with your belly button. Use this number, not your jeans size: a pair labelled 33 usually measures 34 - 35 around.',
  },
  sleeve: {
    label: 'Sleeve',
    body: 'Ask someone to help. Stand with your arm relaxed at your side and measure from the center back of your neck, across the top of your shoulder and down the outside of your arm to your wrist bone.',
  },
  hip: {
    label: 'Hip',
    body: 'Feet together, measure around the fullest part of your hips and seat, keeping the tape level all the way round.',
  },
} as const satisfies Record<string, MeasurePoint>;

/**
 * One body scale for the whole range, set on our fit model, who wears an L in
 * every piece: 41" chest, 35" sleeve, 34" waist (at the navel), 40" hip, 32" inseam, an
 * athletic build. An athletic build runs broad through the chest and seat for
 * its waist, so he sits in the lower half of L's chest (40.5 - 42.5), mid-L in hip
 * (39 - 41) and in the lower half of its waist (33.5 - 35.5). Sizes step 2.5" a size, the
 * factories' grade (1.25" flat).
 */
const CHEST_IN = ['35.5 - 37.5', '38 - 40', '40.5 - 42.5', '43 - 45'] as const;
const CHEST_CM = ['90 - 95', '97 - 102', '103 - 108', '109 - 114'] as const;
const WAIST_IN = ['28.5 - 30.5', '31 - 33', '33.5 - 35.5', '36 - 38'] as const;
const WAIST_CM = ['72 - 77', '79 - 84', '85 - 90', '91 - 97'] as const;
const HIP_IN = ['34 - 36', '36.5 - 38.5', '39 - 41', '41.5 - 43.5'] as const;
const HIP_CM = ['86 - 91', '93 - 98', '99 - 104', '105 - 110'] as const;

/** The fit-model line under each explainer. */
const FIT_MODEL =
  'Our fit model wears an L in every piece: 41" chest, 35" sleeve, 34" waist, 40" hip, 32" inseam.';

const SIZES = ['S', 'M', 'L', 'XL'] as const;

/** Zips per-measurement columns into rows: `rows([chest, waist])[0]` is S. */
const rows = (columns: ReadonlyArray<ReadonlyArray<string>>): ReadonlyArray<SizeRow> =>
  SIZES.map((size, index) => ({ size, values: columns.map((column) => column[index] ?? '') }));

const units = (
  inches: ReadonlyArray<ReadonlyArray<string>>,
  centimetres: ReadonlyArray<ReadonlyArray<string>>
): SizeGuideData['units'] => ({
  in: { label: SIZE_GUIDE_COPY.units.in, rows: rows(inches) },
  cm: { label: SIZE_GUIDE_COPY.units.cm, rows: rows(centimetres) },
});

const SHIRT: SizeGuideData = {
  columns: ['Chest', 'Waist', 'Hip'],
  units: units([CHEST_IN, WAIST_IN, HIP_IN], [CHEST_CM, WAIST_CM, HIP_CM]),
  howToMeasure: {
    body: howToBody('chest, waist, and hips'),
    fitModel: FIT_MODEL,
    image: filesImage('size-guide-shirt.jpg', {
      v: 1796258828,
      width: 1325,
      height: 1656,
      alt: 'The tee, front on, with the chest, waist and hip measuring points marked',
    }),
    points: [POINT.chest, POINT.waist, POINT.hip],
  },
};

/**
 * Same chest and waist scale as the tee; the quarter-zip's L (42" garment
 * chest, PO#00001) wears closer than the tee's (44.5"). Sleeve is centre back
 * to wrist, set on the fit model's 35" (mid-L), stepping 0.5" a size like the
 * tech pack's raglan sleeve.
 */
const QUARTER_ZIP: SizeGuideData = {
  columns: ['Chest', 'Waist', 'Sleeve'],
  units: units(
    [CHEST_IN, WAIST_IN, ['33.5 - 34.5', '34 - 35', '34.5 - 35.5', '35 - 36']],
    [CHEST_CM, WAIST_CM, ['85 - 88', '86 - 89', '88 - 90', '89 - 91']]
  ),
  howToMeasure: {
    body: howToBody('chest, waist, and sleeve'),
    fitModel: FIT_MODEL,
    image: filesImage('size-guide-quarter-zip.jpg', {
      v: 1796258828,
      width: 1325,
      height: 1656,
      alt: 'The quarter-zip, front on, with the chest, waist and sleeve measuring points marked',
    }),
    points: [POINT.chest, POINT.waist, POINT.sleeve],
  },
};

/** Inseam is the jogger's own length and grows with size: the L is 32". */
const JOGGERS: SizeGuideData = {
  columns: ['Waist', 'Hip', 'Inseam'],
  units: units(
    [WAIST_IN, HIP_IN, ['30', '31', '32', '33']],
    [WAIST_CM, HIP_CM, ['76', '79', '81', '84']]
  ),
  howToMeasure: {
    body: howToBody('hips, waist, and inseam'),
    fitModel: FIT_MODEL,
    image: filesImage('size-guide-joggers.jpg', {
      v: 1796258828,
      width: 1325,
      height: 1974,
      alt: 'The joggers, front on, with the waist, hip and inseam measuring points marked',
    }),
    points: [
      POINT.hip,
      POINT.waistband,
      {
        label: 'Inseam',
        body: 'Stand straight, feet slightly apart, and measure from the crotch down the inside of your leg to your ankle bone. Easier: lay a pair of pants that fit flat and measure the inside seam.',
      },
    ],
  },
};

/** One inseam across the range: 6", with a 5" liner. */
const SHORTS: SizeGuideData = {
  columns: ['Waist', 'Hip', 'Inseam'],
  units: units(
    [WAIST_IN, HIP_IN, ['6', '6', '6', '6']],
    [WAIST_CM, HIP_CM, ['15', '15', '15', '15']]
  ),
  howToMeasure: {
    body: howToBody('hips, waist, and inseam'),
    fitModel: FIT_MODEL,
    image: filesImage('size-guide-shorts.jpg', {
      v: 1796258828,
      width: 1325,
      height: 1656,
      alt: 'The shorts, side on, with the waist, hip and inseam measuring points marked',
    }),
    points: [
      POINT.hip,
      POINT.waistband,
      {
        label: 'Inseam',
        body: 'Every size has a 6" inseam, measured from the crotch seam to the hem, over a 5" liner. Hold it against a pair of shorts you like to compare.',
      },
    ],
  },
};

/** Shopify product type → guide. Keys are the product types as set in admin. */
const SIZE_GUIDE_BY_PRODUCT_TYPE: Readonly<Record<string, SizeGuideData>> = {
  Shirt: SHIRT,
  Shorts: SHORTS,
  Quarterzip: QUARTER_ZIP,
  Joggers: JOGGERS,
};

/** The guide for a product type, or `null` when it has none (the hat). */
export const getSizeGuide = (productType: string | null | undefined): SizeGuideData | null =>
  (productType && SIZE_GUIDE_BY_PRODUCT_TYPE[productType]) || null;

/**
 * The selected size's body measurements, one per guide column, in inches
 * (the US market's unit), for the readout under the PDP size bar. `size` is
 * the selector's short label (S/M/L/XL); a size the guide doesn't list gets
 * none.
 */
export const getSizeMeasurements = (
  guide: SizeGuideData,
  size: string
): Array<{ label: string; value: string }> => {
  const row = guide.units.in.rows.find((candidate) => candidate.size === size);
  if (!row) return [];
  return guide.columns.map((label, index) => ({ label, value: `${row.values[index] ?? ''}"` }));
};
