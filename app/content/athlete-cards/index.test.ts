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

  it('returns null for a handle without a card', () => {
    expect(getAthleteCard('nobody')).toBeNull();
    expect(getAthleteCard(undefined)).toBeNull();
  });
});
