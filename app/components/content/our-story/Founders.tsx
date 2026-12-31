import { useState } from 'react';

import { Container } from '~/components/common/Container';
import { Heading } from '~/components/common/Heading';
import { ChapterLabel } from '~/components/content/our-story/ChapterLabel';
import { FoundersDesktop } from '~/components/content/our-story/FoundersDesktop';
import { FoundersMobile } from '~/components/content/our-story/FoundersMobile';
import { STORY_BODY, STORY_GUTTER } from '~/components/content/our-story/styles';
import { type FounderKey, OUR_STORY } from '~/content/our-story';
import { cn } from '~/lib/cn';

/**
 * The founders chapter. The two layouts are different pieces (panels that open
 * between the portraits, or a stacked panel under them), so both are rendered and
 * CSS shows one. They share the choice: desktop starts closed until Gabe's
 * opens on scroll, and with nobody chosen the phone layout shows Gabe.
 */
export const Founders = () => {
  const { founders } = OUR_STORY;
  const [open, setOpen] = useState<FounderKey | null>(null);
  return (
    <section className="bg-story-light text-ink pt-12 lg:pt-20 lg:pb-20">
      <Container className={STORY_GUTTER}>
        <ChapterLabel number={founders.number} title={founders.label} className="lg:hidden" />
        {/* The same label at the size this chapter's desktop design gives it. */}
        <p className="hidden items-baseline gap-6.5 text-[2rem] leading-[0.92] font-semibold text-black lg:flex">
          <span>
            {founders.number}/<span className="text-story-count/46">{OUR_STORY.chapterCount}</span>
          </span>
          <span className="font-story uppercase">{founders.label}</span>
        </p>
        <div className="mt-5 lg:mt-10 lg:flex lg:items-end lg:justify-between lg:gap-10">
          <Heading
            size="none"
            variant="story"
            className="tracking-header text-[4rem] leading-[0.95] lg:text-8xl lg:leading-[0.95] lg:tracking-normal"
          >
            {founders.title}
          </Heading>
          <p
            className={cn(
              STORY_BODY,
              'text-ink/80 lg:text-ink mt-4 max-w-80 md:max-w-110 lg:mt-0 lg:w-85 lg:shrink-0'
            )}
          >
            {founders.body}
          </p>
        </div>
      </Container>
      <FoundersDesktop open={open} onOpenChange={setOpen} />
      <FoundersMobile selected={open ?? 'gabe'} onSelect={setOpen} />
    </section>
  );
};
