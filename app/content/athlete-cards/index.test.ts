import { describe, expect, it } from 'vitest';

import { ATHLETE_SIGNINGS } from '~/content/athlete-signing';

import { ATHLETE_CARDS, getAthleteCard } from './index';

describe('ATHLETE_CARDS', () => {
  it.each(Object.keys(ATHLETE_CARDS))('%s belongs to a signing page', (handle) => {
    expect(ATHLETE_SIGNINGS[handle]).toBeDefined();
  });

  it.each(Object.entries(ATHLETE_CARDS))(
    '%s prints a bare handle and a padded number',
    (_, card) => {
      expect(card.handle).not.toMatch(/^@/);
      expect(card.cardNumber).toMatch(/^\d{3}$/);
    }
  );

  it.each(Object.entries(ATHLETE_CARDS))(
    '%s shares its front art when it has generated art, on a hex ground',
    (_, card) => {
      if (card.art.mode !== 'designed') return;
      expect(card.shareArt?.src).toMatch(/^https:\/\/cdn\.shopify\.com\//);
      expect(card.shareArt?.alt).toBeTruthy();
      expect(card.palette.base).toMatch(/^#[0-9a-f]{6}$/i);
    }
  );

  it('returns null for a handle without a card', () => {
    expect(getAthleteCard('nobody')).toBeNull();
    expect(getAthleteCard(undefined)).toBeNull();
  });
});
