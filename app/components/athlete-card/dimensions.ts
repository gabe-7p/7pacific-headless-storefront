/**
 * Real-world sizes of the card and its graded case, in scene units.
 *
 * Unit scale: **1 scene unit = 1 cm** (10 mm). Every size is written in
 * millimetres and converted once through `mm()`, so the numbers here read
 * straight off a ruler. A standard trading card is 63.5 × 88.9 mm; the slab
 * follows the common graded-case footprint.
 */

const mm = (value: number) => value / 10;

export const CARD = {
  width: mm(63.5),
  height: mm(88.9),
  thickness: mm(0.4),
  radius: mm(3),
};

/**
 * The Figma artboards the generated textures are drawn on, in px. The card
 * artboard has the card's own ratio (63.5 : 88.9); the label's sets the
 * label window's height.
 */
export const CARD_ARTBOARD = { width: 1500, height: 2100 };
export const LABEL_ARTBOARD = { width: 1824, height: 560 };

const SLAB_HEIGHT = mm(136);
const SLAB_MARGIN = mm(5.5);
const LABEL_WIDTH = mm(72);
const LABEL_HEIGHT = (LABEL_WIDTH * LABEL_ARTBOARD.height) / LABEL_ARTBOARD.width;
/** Acrylic between the label window and the card well. */
const DIVIDER = mm(6);
/** Clearance around the card inside its well. */
const WELL_GAP = mm(1.25);

const labelTop = SLAB_HEIGHT / 2 - SLAB_MARGIN;
const wellTop = labelTop - LABEL_HEIGHT - DIVIDER;
const wellHeight = CARD.height + WELL_GAP * 2;

export const SLAB = {
  width: mm(82),
  height: SLAB_HEIGHT,
  depth: mm(7),
  radius: mm(4),
  /** The chamfer that catches the light along every edge. */
  bevel: mm(0.9),
  label: { width: LABEL_WIDTH, height: LABEL_HEIGHT, centerY: labelTop - LABEL_HEIGHT / 2 },
  well: {
    width: CARD.width + WELL_GAP * 2,
    height: wellHeight,
    centerY: wellTop - wellHeight / 2,
  },
};

/** Where the card sits: centred in its well, at the slab's mid-plane. */
export const CARD_CENTER_Y = SLAB.well.centerY;
