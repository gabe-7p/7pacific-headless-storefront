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
 * Shared opening of every explainer: how to take the measurements at all.
 * Body, not garment: a shopper's jeans label runs 1.5 - 2" under their real
 * waist, so the copy steers them to a tape.
 */
const HOW_TO =
  'Measure your body, not a garment you own. Use a soft tape measure over underwear or a thin layer, keep it level and snug without pulling tight, and breathe out normally.';

const BETWEEN_SIZES = 'Between sizes? Size down for a closer, athletic fit or up for more room.';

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
  hip: {
    label: 'Hip',
    body: 'Feet together, measure around the fullest part of your hips and seat, keeping the tape level all the way round.',
  },
  sleeve: {
    label: 'Sleeve',
    body: 'Ask someone to help. With your arm relaxed at your side, measure from the center back of your neck, over the top of your shoulder and down to your wrist bone.',
  },
} as const satisfies Record<string, MeasurePoint>;

/**
 * One body scale for the whole range, set on our fit model, who wears an L in
 * every piece: 34" waist (at the navel), 40" hip, 32" inseam, an athletic
 * build. An athletic build runs broad through the chest and seat for its
 * waist, so he sits in the lower half of L's waist (33.5 - 35.5) and the middle
 * of its hip (39 - 41). Sizes step 2.5" a size, the factories' grade (1.25"
 * flat). His chest wasn't measured: L chest stays 39 - 41, the tee's range.
 */
const CHEST_IN = ['34 - 36', '36.5 - 38.5', '39 - 41', '41.5 - 43.5'] as const;
const CHEST_CM = ['86 - 91', '93 - 98', '99 - 104', '105 - 110'] as const;
const WAIST_IN = ['28.5 - 30.5', '31 - 33', '33.5 - 35.5', '36 - 38'] as const;
const WAIST_CM = ['72 - 77', '79 - 84', '85 - 90', '91 - 97'] as const;
const HIP_IN = ['34 - 36', '36.5 - 38.5', '39 - 41', '41.5 - 43.5'] as const;
const HIP_CM = ['86 - 91', '93 - 98', '99 - 104', '105 - 110'] as const;

/** The fit-model line under each explainer. */
const FIT_MODEL = 'Our fit model wears an L in every piece: 34" waist, 40" hip, 32" inseam.';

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
    body: `${HOW_TO} Take your chest, waist and hip as below, then find the row they fall in. ${BETWEEN_SIZES}`,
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
 * Same body scale as the tee; the quarter-zip's L (42" garment chest, PO#00001)
 * wears closer than the tee's (44.5"). Sleeve is centre back to wrist, with
 * room for the thumbhole cuff.
 */
const QUARTER_ZIP: SizeGuideData = {
  columns: ['Chest', 'Waist', 'Sleeve'],
  units: units(
    [CHEST_IN, WAIST_IN, ['33.5 - 34.5', '34 - 35', '34.5 - 35.5', '35 - 36']],
    [CHEST_CM, WAIST_CM, ['85 - 88', '86 - 89', '88 - 90', '89 - 91']]
  ),
  howToMeasure: {
    body: `${HOW_TO} Take your chest, waist and sleeve as below, then find the row they fall in. It cuts closer than the tee. ${BETWEEN_SIZES}`,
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
    body: `${HOW_TO} Pick your size by waist and hip, then check the inseam: each size has its own length, so match it to yours. ${BETWEEN_SIZES}`,
    fitModel: FIT_MODEL,
    image: filesImage('size-guide-joggers.jpg', {
      v: 1796258828,
      width: 1325,
      height: 1974,
      alt: 'The joggers, front on, with the waist, hip and inseam measuring points marked',
    }),
    points: [
      POINT.waistband,
      POINT.hip,
      {
        label: 'Inseam',
        body: 'Stand straight, feet slightly apart, and measure from the crotch down the inside of your leg to your ankle bone. Easier: lay a pair of pants that fit flat and measure the inside seam.',
      },
    ],
  },
};

/** One inseam across the range: 6.5" outer, with a 5" liner. */
const SHORTS: SizeGuideData = {
  columns: ['Waist', 'Hip', 'Inseam'],
  units: units(
    [WAIST_IN, HIP_IN, ['6.5', '6.5', '6.5', '6.5']],
    [WAIST_CM, HIP_CM, ['16.5', '16.5', '16.5', '16.5']]
  ),
  howToMeasure: {
    body: `${HOW_TO} Pick your size by waist and hip as below. ${BETWEEN_SIZES}`,
    fitModel: FIT_MODEL,
    image: filesImage('size-guide-shorts.jpg', {
      v: 1796258828,
      width: 1325,
      height: 1656,
      alt: 'The shorts, side on, with the waist, hip and inseam measuring points marked',
    }),
    points: [
      POINT.waistband,
      POINT.hip,
      {
        label: 'Inseam',
        body: 'Nothing to measure: every size has a 6.5" inseam, crotch seam to hem, over a 5" liner.',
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
