import { filesImage, shopifyImage } from '~/lib/shopifyFiles';

import { CARD_PALETTES } from './palettes';
import type { AthleteCardContent, CardAsset } from './types';

/** The `v=` Files gave the card's uploads (Dec 2026). */
const FILES_V = 1796418065;
/** The athlete layer and the portrait were replaced in place, which gave each a new `v=`. */
const ATHLETE_V = 1796420221;
const PORTRAIT_V = 1796421128;
/** One of the card's art layers on Shopify Files (1440 × 2016 source, uploaded at 1200 × 1680). */
const layer = (filename: string, v = FILES_V): CardAsset => ({
  src: shopifyImage(filename, { v }),
  width: 1200,
  height: 1680,
});

/**
 * Cam Van's card, as laid out in the Figma section "Athlete Card — Cam
 * (@camthemanvan)" (Dec 2026), in Stag Gold. The numbers are his World
 * Athletics personal bests and the breakdown count from his Instagram; the
 * TODO marks are what he hasn't confirmed yet.
 */
export const CAM_VAN_CARD = {
  displayName: 'Cam',
  handle: 'camthemanvan',
  cardNumber: '002',
  role: 'Athlete Creator',
  // TODO confirm: naming the movement-analysis side (Couro) on the card.
  specialty: 'Long Jump · Movement Analysis',
  credential: 'NCAA All-American',
  // TODO confirm: the knee-surgery line, and naming Couro.
  bio: 'NCAA All-American at Claremont McKenna who went to law school, then came back to jump as a pro: 7.68m in 2025. Cam founded Couro to study how athletes move, and has broken down 114 jumps for other athletes. Training back from knee surgery in 2026.',
  // Gabe's pick (Dec 2026).
  quote: 'Make sure you always warm up!',
  // TODO confirm: 7.68m (World Athletics, Apr 2025) is still his PB.
  highlight: { label: 'Long Jump', value: '7.68m' },
  statsTitle: 'Personal Bests',
  // TODO confirm: the triple and high jump bests (World Athletics, 2017 and 2016) still stand.
  stats: [
    { label: 'Long Jump', value: '7.68m' },
    { label: 'Triple Jump', value: '15.02m' },
    { label: 'High Jump', value: '2.03m' },
    { label: 'Jump Breakdowns', value: '114' },
  ],
  facts: ['Focus: Penultimate Step', 'Off the Runway: Lawyer + Founder'],
  palette: CARD_PALETTES.stagGold,
  art: {
    mode: 'designed',
    // TODO confirm: the pose (hang, arms up in a V) matches how he jumps.
    layers: {
      background: layer('athlete-card-cam-bg.webp'),
      // Cut from the Figma flat composite, so the 3D front shows that figure.
      athlete: layer('athlete-card-cam-athlete.webp', ATHLETE_V),
      fx: layer('athlete-card-cam-fx.webp'),
    },
  },
  // A comic headshot from his own headshot, in the card's style.
  portrait: {
    src: shopifyImage('athlete-card-cam-portrait.webp', { v: PORTRAIT_V }),
    width: 290,
    height: 347,
  },
  // The front composite; the same file is his signing page's hero.
  shareArt: filesImage('cam-van-athlete.webp', {
    v: 1796421128,
    width: 1440,
    height: 2016,
    alt: 'Cam Van mid-jump over the sand pit, comic-book style',
  }),
} satisfies AthleteCardContent;
