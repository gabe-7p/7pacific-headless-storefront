import type { AthleteCardContent } from './types';

/**
 * Dakotah Riemer's card. PLACEHOLDER numbers: the highlight, the stats and
 * the card number are stand-ins until he confirms them. The credential,
 * quote and facts come from his signing page (`athlete-signing/kody-riemer.ts`).
 */
export const KODY_RIEMER_CARD = {
  displayName: 'Dakotah Riemer',
  handle: 'kodyriemer',
  cardNumber: '007',
  role: 'Athlete Creator',
  specialty: 'Explosive Power · Plyometrics',
  credential: '2x All-Conference',
  bio: 'Two-time All-Conference college football player out of Menasha, WI. Kept the standard when the season ended: sprints, leg days, and the mindset he puts in front of 14K people every day.',
  quote: 'Dare to be great.',
  highlight: { label: 'Vert', value: '38"' },
  stats: [
    { label: 'Vertical', value: '38"' },
    { label: 'Broad Jump', value: '10\'6"' },
    { label: 'Box Jump', value: '54"' },
    { label: '10-yd', value: '1.55s' },
  ],
  facts: ['Football x Strength', 'Menasha, WI', 'Fitness · Motivation · Mindset'],
  art: { mode: 'placeholder' },
} satisfies AthleteCardContent;
