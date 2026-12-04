import { filesImage } from '~/lib/shopifyFiles';

import type { AthleteSigningOverrides } from './types';

/**
 * Cameron "Cam" Van — horizontal jumper from Atherton (Sacred Heart Prep
 * '13), NCAA All-American at Claremont McKenna ('17, CMS Athletics
 * spotlight Feb 2026), long jump PB 7.68m (World Athletics, Apr 2025),
 * lawyer, and founder
 * of Couro (@couroforathletes). Known for his numbered Jump Breakdown series
 * (Pt. 114 as of Dec 2026) and self-analysis reels; trains at Kezar.
 * @camthemanvan, ~3.3K followers.
 */
export const CAM_VAN = {
  transmissionLine: 'Atherton → San Francisco · 12.04.2026',
  eyebrowLine: 'Official // Athlete Signing · 12.04.2026',
  headline: { name: 'Cam Van.' },
  body: 'It’s official. We created this page to welcome you to the 7Pacific Athlete Creator team. All-American in the \
  horizontal jumps, a lawyer, a founder, and you still find the time to break down 114 jumps for other athletes: the \
  penultimate step, the first phase, the small things that add distance. You teach jumpers to see their own work, and \
  that’s the athlete we build for. Scroll down to watch a personal message from us about why we’re fired up to have you \
  on the team.',
  hero: {
    locationLine: 'San Francisco · 37.77N',
    // The comic art from his athlete card (Higgsfield, Dec 2026) until a photo shoot.
    image: filesImage('cam-van-athlete.webp', {
      v: 1796421128,
      width: 1440,
      height: 2016,
      alt: 'Cam Van mid-jump over the sand pit, comic-book style',
    }),
  },
  founderVideo: {
    // Not recorded yet; FounderVideo renders its placeholder while src is ''.
    src: '',
    poster: '',
    duration: '00:00',
  },
  readout: {
    // His World Athletics personal best (04.2025).
    stat: { label: 'Long Jump PB', value: '7.68m', verified: true },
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
