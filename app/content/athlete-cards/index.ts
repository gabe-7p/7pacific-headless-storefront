/**
 * Athlete trading cards — the 3D graded card at the top of an athlete's
 * signing page (`components/athlete-card/AthleteCard`). Keyed by the same URL
 * handle as `ATHLETE_SIGNINGS`; a signing without an entry here simply has no
 * card. Adding one is a new `AthleteCardContent` file plus one line below and
 * its asset folder (public/athlete-cards/README.md).
 *
 * `getAthleteCard` is the one data seam: moving cards to a Shopify metaobject
 * replaces it with a loader query that returns the same type, and nothing
 * under `components/athlete-card/` changes.
 */

import { BRAND } from '~/content/brand';

import { KODY_RIEMER_CARD } from './kody-riemer';
import type { AthleteCardContent } from './types';

export type { AthleteCardContent } from './types';

/** The words every card shares, printed onto its generated textures. */
export const CARD_COPY = {
  /** Slab label, beside the card number. */
  numberLabel: 'Athlete No.',
  /** Card back header. */
  rosterLine: 'Athlete Creator Roster',
  /** Slab label back. */
  certifiedLine: 'Roster Certified',
  statsTitle: 'Combine',
  factsTitle: 'File Notes',
  /** Card front while `art.mode` is `placeholder`. */
  artPending: 'Athlete art pending',
  /** The 3D stage's accessible role, name and description. */
  stageRole: '3D card',
  stageLabel: (name: string) => `${name}'s ${BRAND.name} athlete card in a graded case`,
  stageDescription: (card: AthleteCardContent) =>
    `Card No. ${card.cardNumber}: ${card.displayName}, ${card.role}. ${card.specialty}. ${card.credential}. ${card.highlight.label} ${card.highlight.value}.`,
};

/** URL handle → card. */
export const ATHLETE_CARDS: Record<string, AthleteCardContent> = {
  'kody-riemer': KODY_RIEMER_CARD,
};

/** Returns null for a handle without a card. */
export const getAthleteCard = (handle: string | undefined) =>
  (handle && ATHLETE_CARDS[handle]) || null;
