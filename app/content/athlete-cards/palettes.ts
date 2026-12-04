import type { CardPalette } from './types';

/**
 * The named palettes cards print in, copied from the library in
 * .claude/skills/athlete-card/palettes.md the first time a card uses one.
 * Every palette there passes the four contrast checks; keep the hexes in step.
 */
export const CARD_PALETTES = {
  /** Classic CMYK comic: cyan and magenta on navy, yellow plate. */
  neonPrint: {
    base: '#0b1026',
    ink: '#07080d',
    accentA: '#00e5ff',
    accentB: '#ff2bd6',
    highlight: '#f5ff3b',
    paper: '#f4f1ea',
  },
  /** Maroon and gold, rose plate. */
  stagGold: {
    base: '#1c0812',
    ink: '#07080d',
    accentA: '#ffb81c',
    accentB: '#2ec4ff',
    highlight: '#ffb8c6',
    paper: '#f4f1ea',
  },
} satisfies Record<string, CardPalette>;
