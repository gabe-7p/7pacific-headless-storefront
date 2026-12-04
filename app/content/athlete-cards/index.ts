/**
 * Athlete trading cards — the 3D graded card at the top of an athlete's
 * signing page (`components/athlete-card/AthleteCard`). Keyed by the same URL
 * handle as `ATHLETE_SIGNINGS`; a signing without an entry here simply has no
 * card. Adding one is a new `AthleteCardContent` file plus one line below and
 * its art on Shopify Files (docs/runbooks/add-an-athlete-card.md).
 *
 * `getAthleteCard` is the one data seam: moving cards to a Shopify metaobject
 * replaces it with a loader query that returns the same type, and nothing
 * under `components/athlete-card/` changes.
 */

import { BRAND } from '~/content/brand';

import { KODY_RIEMER_CARD } from './kody-riemer';
import type { AthleteCardContent } from './types';

export type { AthleteCardContent, CardAsset } from './types';

/** The series every current card belongs to (the Figma "Athlete Series 2026"). */
export const CARD_SERIES = { name: 'Athlete Series', year: 2026, printRun: 100 };

/** The label serial: 7P-26-0001 for card 001 of the 2026 series. */
export const cardSerial = (cardNumber: string) =>
  `7P-${String(CARD_SERIES.year).slice(-2)}-${cardNumber.padStart(4, '0')}`;

/**
 * The card's print inks, sampled from the Figma card front, back and label.
 * These are the collectible's own comic palette (the series art direction),
 * not site UI colours, which stay in tailwind.css.
 */
export const CARD_INKS = {
  night: '#0b1026',
  stripe: '#2f1440',
  panel: '#0b0912',
  cyan: '#00e5ff',
  yellow: '#f5ff3b',
  magenta: '#ff2bd6',
  ink: '#07080d',
  paper: '#f4f1ea',
  white: '#ffffff',
};

/** The words every card shares, printed onto its generated textures. */
export const CARD_COPY = {
  /** "No. 001 · Athlete Series 2026" */
  seriesLine: (card: AthleteCardContent) =>
    `No. ${card.cardNumber} · ${CARD_SERIES.name} ${CARD_SERIES.year}`,
  /** Slab label: "7Pacific Athlete No. 001 · @handle" */
  labelLine: (card: AthleteCardContent) =>
    `${BRAND.name} Athlete No. ${card.cardNumber} · @${card.handle}`,
  /** Card back footer: "7Pacific Athlete Series · 2026 · 001 / 100" */
  footerLine: (card: AthleteCardContent) =>
    `${BRAND.name} ${CARD_SERIES.name} · ${CARD_SERIES.year} · ${card.cardNumber} / ${String(CARD_SERIES.printRun).padStart(3, '0')}`,
  statsTitle: 'Combine Numbers',
  bioTitle: 'Scouting Report',
  raceTitle: 'Race File',
  /** Slab label back. */
  certifiedLine: 'Roster Certified',
  /** Card front while `art.mode` is `placeholder`. */
  artPending: 'Athlete art pending',
  /** The 3D stage's accessible role, name, description and visible hint. */
  stageRole: '3D card',
  stageLabel: (name: string) => `${name}'s ${BRAND.name} athlete card in a graded case`,
  stageDescription: (card: AthleteCardContent) =>
    `Card No. ${card.cardNumber}: ${card.displayName}, ${card.role}. ${card.specialty}. ${card.highlight.label} ${card.highlight.value}. Drag to turn the card, double-tap to flip it; with the keyboard, arrow keys turn it and Enter flips it.`,
  hint: 'Drag to turn · Double-tap to flip',
  /** Under the card: the welcome and the rest of the page are below it. */
  scrollCue: 'Scroll to read more',
};

/** URL handle → card. */
export const ATHLETE_CARDS: Record<string, AthleteCardContent> = {
  'kody-riemer': KODY_RIEMER_CARD,
};

/** Returns null for a handle without a card. */
export const getAthleteCard = (handle: string | undefined) =>
  (handle && ATHLETE_CARDS[handle]) || null;
