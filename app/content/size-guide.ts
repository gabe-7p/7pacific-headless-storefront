/**
 * The PDP size guides — one per product type, each a measurement table and a
 * "how to measure" explainer (rendered by `components/product/SizeGuide`).
 *
 * The numbers are body, not garment, measurements: what to measure on yourself
 * to pick a size. They are derived from the factory tech packs (Designable for
 * the tee and shorts, Harry's 7P-3002 / 7P-8002 for the quarter-zip and joggers)
 * by doubling the flat widths and taking off the fit's ease. The two exceptions
 * are garment lengths, stated as the garment measures: the joggers' and the
 * shorts' inseams.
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

const FIT_NOTE =
  'Take note of the fit comments as well: an athletic fit sits closer than a relaxed fit.';

const POINT = {
  chest: {
    label: 'Chest',
    body: 'Measure around the fullest part of your chest, making sure the tape measure is parallel to the ground.',
  },
  waist: {
    label: 'Waist',
    body: 'Measure around the narrowest part of your waist, above your hip bones.',
  },
  hip: {
    label: 'Hip',
    body: 'Measure around the fullest part of your hips. Make sure the tape measure is parallel to the ground and fits comfortably.',
  },
  sleeve: {
    label: 'Sleeve',
    body: 'With your arm relaxed at your side, measure from the center back of your neck, over the shoulder and down to your wrist bone.',
  },
} as const satisfies Record<string, MeasurePoint>;

/** The tee's range, which the shorts share for waist and hip. */
const CHEST_IN = ['34 - 36', '36.5 - 38.5', '39 - 41', '41.5 - 43.5'] as const;
const CHEST_CM = ['86 - 91', '93 - 98', '99 - 104', '105 - 110'] as const;
const WAIST_IN = ['29 - 31', '31.5 - 33.5', '34 - 36', '36.5 - 38.5'] as const;
const WAIST_CM = ['74 - 79', '80 - 85', '86 - 91', '93 - 98'] as const;
const HIP_IN = ['33.5 - 35.5', '36.5 - 38.5', '39.5 - 41.5', '42.5 - 44.5'] as const;
const HIP_CM = ['85 - 90', '93 - 98', '100 - 105', '108 - 113'] as const;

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
    body: `To find your size, use a tape measure to measure your chest, waist and hips, then find them in the table. ${FIT_NOTE}`,
    image: filesImage('size-guide-shirt.jpg', {
      width: 1325,
      height: 1656,
      alt: 'The tee, front on, with the chest, waist and hip measuring points marked',
    }),
    points: [POINT.chest, POINT.waist, POINT.hip],
  },
};

/**
 * The quarter-zip runs about an inch smaller through the chest than the tee:
 * PO#00001 shipped at the 12-May tech pack (L chest 21" flat). Sleeve is centre
 * back to wrist, with room for the thumbhole cuff.
 */
const QUARTER_ZIP: SizeGuideData = {
  columns: ['Chest', 'Waist', 'Sleeve'],
  units: units(
    [
      ['33 - 35', '35.5 - 37.5', '38 - 40', '40.5 - 42.5'],
      WAIST_IN,
      ['33.5 - 34.5', '34 - 35', '34.5 - 35.5', '35 - 36'],
    ],
    [
      ['84 - 89', '90 - 95', '97 - 102', '103 - 108'],
      WAIST_CM,
      ['85 - 88', '86 - 89', '88 - 90', '89 - 91'],
    ]
  ),
  howToMeasure: {
    body: `To find your size, use a tape measure to measure your chest, waist and sleeve, then find them in the table. ${FIT_NOTE}`,
    image: filesImage('size-guide-quarter-zip.jpg', {
      width: 1325,
      height: 1656,
      alt: 'The quarter-zip, front on, with the chest, waist and sleeve measuring points marked',
    }),
    points: [POINT.chest, POINT.waist, POINT.sleeve],
  },
};

/**
 * The elastic waistband stretches across a 4" span per size, so the waist and
 * hip ranges are wider than the tee's and overlap at 2.5" steps. Anchored on
 * fit: a 33 x 32 jean wears the L. Inseam is the garment's and grows with size.
 */
const JOGGERS: SizeGuideData = {
  columns: ['Waist', 'Hip', 'Inseam'],
  units: units(
    [
      ['27 - 31', '29.5 - 33.5', '32 - 36', '34.5 - 38.5'],
      ['33 - 37', '35.5 - 39.5', '38 - 42', '40.5 - 44.5'],
      ['30', '31', '32', '33'],
    ],
    [
      ['69 - 79', '75 - 85', '81 - 91', '88 - 98'],
      ['84 - 94', '90 - 100', '97 - 107', '103 - 113'],
      ['76', '79', '81', '84'],
    ]
  ),
  howToMeasure: {
    body: `To find your size, measure your waist and hips, then check the inseam: it is the second number on a pair of jeans, so a 33 x 32 wears an L. ${FIT_NOTE}`,
    image: filesImage('size-guide-joggers.jpg', {
      width: 1325,
      height: 1974,
      alt: 'The joggers, front on, with the waist, hip and inseam measuring points marked',
    }),
    points: [
      POINT.waist,
      POINT.hip,
      {
        label: 'Inseam',
        body: "Measure from the crotch down the inside of your leg to your ankle bone. The table gives each size's inseam.",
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
    body: `To find your size, use a tape measure to measure your waist and hips, then find them in the table. ${FIT_NOTE}`,
    image: filesImage('size-guide-shorts.jpg', {
      width: 1325,
      height: 1656,
      alt: 'The shorts, side on, with the waist, hip and inseam measuring points marked',
    }),
    points: [
      POINT.waist,
      POINT.hip,
      {
        label: 'Inseam',
        body: 'Every size has a 6.5" inseam, crotch seam to hem, over a 5" liner.',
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
