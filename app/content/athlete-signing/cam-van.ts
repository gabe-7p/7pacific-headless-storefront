import type { AthleteSigningOverrides } from './types';

/**
 * Cam Van — horizontal jumper (long and triple jump; credited as an
 * All-American on @harperestewart's biomechanics reel), lawyer, and founder
 * of Couro (@couroforathletes). Known for his numbered Jump Breakdown series
 * (Pt. 114 as of Dec 2026) and self-analysis reels; trains at Kezar.
 * @camthemanvan, ~3.3K followers.
 */
export const CAM_VAN = {
  transmissionLine: 'Kezar → San Francisco · 12.04.2026',
  eyebrowLine: 'Official // Athlete Signing · 12.04.2026',
  headline: { name: 'Cam Van.' },
  body: 'It’s official. We created this page to welcome you to the 7Pacific Athlete Creator team. All-American in the \
  horizontal jumps, a lawyer, a founder, and you still find the time to break down 114 jumps for other athletes: the \
  penultimate step, the first phase, the small things that add distance. You teach jumpers to see their own work, and \
  that’s the athlete we build for. Scroll down to watch a personal message from us about why we’re fired up to have you \
  on the team.',
  hero: {
    locationLine: 'San Francisco · 37.77N',
    // No photo on Shopify Files yet; the hero skips the panel while src is ''.
    // Swap for filesImage('<file>', { width, height, alt }) once it's uploaded.
    image: { src: '', width: 1, height: 1, alt: 'Cam Van mid-jump' },
  },
  founderVideo: {
    // Not recorded yet; FounderVideo renders its placeholder while src is ''.
    src: '',
    poster: '',
    duration: '00:00',
  },
  readout: {
    // Counted off his own numbered series on Instagram, not a measured mark.
    stat: { label: 'Jump Breakdowns', value: '114', verified: false },
    scale: { markerPercent: 90, markerLabel: 'All-American' },
    fields: [
      { label: 'Discipline', value: 'Long x Triple Jump' },
      { label: 'Base', value: 'San Francisco' },
      { label: 'Reach', value: '3.3K' },
      { label: 'Off the Runway', value: 'Lawyer · Founder, Couro' },
    ],
  },
  instagram: {
    handle: 'camthemanvan',
    tagline: 'DM for a breakdown.',
    series: ['Long & Triple Jump Breakdowns', 'Self Analysis', 'Post Training Thoughts'],
  },
} satisfies AthleteSigningOverrides;
