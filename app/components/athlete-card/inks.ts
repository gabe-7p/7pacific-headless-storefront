import type { CardPalette } from '~/content/athlete-cards';

/**
 * The colors the generated card surfaces print in, all from the card's
 * palette: its six roles, plus three tones derived from them, so a new
 * palette needs nothing else. Dakotah's Neon Print fixed the mixes: `stripe`
 * lands on #2f1440, `panel` within 3/255 of #0b0912 and `footer` near
 * #8a7fa6, the values the card was first drawn in.
 */
export type CardInks = CardPalette & {
  white: string;
  /** The back's diagonal rays: `accentB` at low strength over `base`. */
  stripe: string;
  /** The stat cells and the front's number tag: `base`, darker. */
  panel: string;
  /** The back's footer line: a grey lifted from `base`, tinted by `accentB`. */
  footer: string;
};

type Rgb = [number, number, number];

const toRgb = (hex: string): Rgb => {
  const value = Number.parseInt(hex.replace('#', ''), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
};

const toHex = (rgb: Rgb) =>
  `#${rgb.map((channel) => Math.round(channel).toString(16).padStart(2, '0')).join('')}`;

/** `from` moved `amount` (0–1) of the way to `to`. */
export const mixHex = (from: string, to: string, amount: number) => {
  const [r1, g1, b1] = toRgb(from);
  const [r2, g2, b2] = toRgb(to);
  return toHex([r1 + (r2 - r1) * amount, g1 + (g2 - g1) * amount, b1 + (b2 - b1) * amount]);
};

/** A hex color as `rgba()` at `alpha`, for halftone dots and fades. */
export const withAlpha = (hex: string, alpha: number) => `rgba(${toRgb(hex).join(',')},${alpha})`;

const WHITE = '#ffffff';

export const cardInks = (palette: CardPalette): CardInks => ({
  ...palette,
  white: WHITE,
  stripe: mixHex(palette.base, palette.accentB, 0.148),
  panel: mixHex(palette.base, palette.ink, 0.8),
  footer: mixHex(mixHex(palette.base, WHITE, 0.5), palette.accentB, 0.09),
});
