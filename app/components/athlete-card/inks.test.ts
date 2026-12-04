import { describe, expect, it } from 'vitest';

import { ATHLETE_CARDS } from '~/content/athlete-cards';
import { CARD_PALETTES } from '~/content/athlete-cards/palettes';

import { cardInks, mixHex, withAlpha } from './inks';

describe('cardInks', () => {
  it('derives Neon Print’s tones from its six roles', () => {
    const inks = cardInks(CARD_PALETTES.neonPrint);
    expect(inks.stripe).toBe('#2f1440');
    expect(inks.panel).toBe('#080a12');
    expect(inks.white).toBe('#ffffff');
  });

  it('mixes and fades hex colors', () => {
    expect(mixHex('#000000', '#ffffff', 0.5)).toBe('#808080');
    expect(withAlpha('#00e5ff', 0.42)).toBe('rgba(0,229,255,0.42)');
  });

  it.each(Object.entries(ATHLETE_CARDS))('%s prints in six hex colors', (_, card) => {
    Object.values(card.palette).forEach((color) => expect(color).toMatch(/^#[0-9a-f]{6}$/));
  });
});
