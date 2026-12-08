import { filesImage, shopifyImage } from '~/lib/shopifyFiles';

import { CARD_PALETTES } from './palettes';
import type { AthleteCardContent, CardAsset } from './types';

/** The `v=` Files gave the card's uploads (Dec 2026). */
const FILES_V = 1796409779;
/** One of the designer's layers on Shopify Files (1440 × 2016 source, uploaded at 1200 × 1680). */
const layer = (filename: string): CardAsset => ({
  src: shopifyImage(filename, { v: FILES_V }),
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
  palette: CARD_PALETTES.neonPrint,
  art: {
    mode: 'designed',
    layers: {
      background: layer('athlete-card-dakotah-bg.webp'),
      athlete: layer('athlete-card-dakotah-athlete.webp'),
      fx: layer('athlete-card-dakotah-fx.webp'),
    },
    // Clears his face from the "No. 001" tag in the top-left corner.
    athleteShift: 0.07,
  },
  portrait: {
    src: shopifyImage('athlete-card-dakotah-portrait.webp', { v: FILES_V }),
    width: 287,
    height: 347,
  },
  // The designer's front composite (Dec 2026).
  shareArt: filesImage('kody-riemer-athlete.webp', {
    v: 1796690489,
    width: 1440,
    height: 2016,
    alt: 'Dakotah Riemer driving a knee up off a shattered plyo box, comic-book style',
  }),
} satisfies AthleteCardContent;
