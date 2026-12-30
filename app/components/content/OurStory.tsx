import { Founders } from '~/components/content/our-story/Founders';
import { Mission } from '~/components/content/our-story/Mission';
import { StoryHero } from '~/components/content/our-story/StoryHero';
import { WhyWeBuiltThis } from '~/components/content/our-story/WhyWeBuiltThis';

/**
 * /pages/our-story, built to its Figma frames (desktop 1448, phone 390; the
 * layouts swap at `lg`). The page keeps that design's own type and colors: the
 * `story` heading face, Inter labels and the `--color-story-*` tokens.
 */
export const OurStory = () => (
  <>
    <StoryHero />
    <Mission />
    <Founders />
    <WhyWeBuiltThis />
  </>
);
