import { athleteCardAssetUrl } from '~/lib/urls';

import type { AthleteCardContent, CardAsset } from './types';

const ASSETS = 'dakotah';
/** The designer's layer size (1440 × 2016 source, served at 1200 × 1680). */
const layer = (file: string): CardAsset => ({
  src: athleteCardAssetUrl(ASSETS, file),
  width: 1200,
  height: 1680,
});

/**
 * Dakotah Riemer's card, as laid out in the Figma card front, back and slab
 * label (Dec 2026). PLACEHOLDER numbers: the highlight and the four stats
 * stand in until he confirms them.
 */
export const KODY_RIEMER_CARD = {
  displayName: 'Dakotah',
  handle: 'kodyriemer',
  cardNumber: '001',
  role: 'Athlete Creator',
  specialty: 'Explosive Power · Plyometrics',
  credential: '2x All-Conference',
  bio: 'Two-time All-Conference collegiate athlete turned coach and creator. Dakotah builds explosive athletes with plyometric programming that 25K followers train with every week. No shortcuts. Just work.',
  quote: 'Dare to be great.',
  highlight: { label: 'Vert', value: '38"' },
  stats: [
    { label: 'Vertical', value: '38"' },
    { label: 'Broad Jump', value: '10\'6"' },
    { label: 'Box Jump', value: '54"' },
    { label: '10-yd Sprint', value: '1.55s' },
  ],
  facts: ['Focus: Speed + Explosion', 'Signature: Knee-Drive Lunge Jump'],
  art: {
    mode: 'designed',
    layers: { background: layer('bg.webp'), athlete: layer('athlete.webp'), fx: layer('fx.webp') },
    // Clears his face from the "No. 001" tag in the top-left corner.
    athleteShift: 0.07,
  },
  portrait: { src: athleteCardAssetUrl(ASSETS, 'portrait.webp'), width: 287, height: 347 },
  still: {
    src: athleteCardAssetUrl(ASSETS, 'still.webp'),
    width: 900,
    height: 1260,
  },
} satisfies AthleteCardContent;
