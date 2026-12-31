import { Container } from '~/components/common/Container';
import { Heading } from '~/components/common/Heading';
import { ChapterLabel } from '~/components/content/our-story/ChapterLabel';
import { MissionCarousel } from '~/components/content/our-story/MissionCarousel';
import { STORY_BODY, STORY_GUTTER } from '~/components/content/our-story/styles';
import { OUR_STORY } from '~/content/our-story';
import { cn } from '~/lib/cn';

const TITLE = 'tracking-header text-[1.75rem] lg:text-[2.5rem] lg:tracking-normal';

export const Mission = () => {
  const { mission } = OUR_STORY;
  return (
    <section className="bg-story-night lg:bg-field-night overflow-hidden pt-12 pb-14 text-white lg:py-24">
      <Container className={STORY_GUTTER}>
        <ChapterLabel number={mission.number} title={mission.label} />
        <div className="mt-5 lg:flex lg:items-start lg:justify-between lg:gap-10">
          <Heading size="none" variant="story" className={cn(TITLE, 'max-w-85 md:max-w-140')}>
            {mission.title}
          </Heading>
          <p
            className={cn(
              STORY_BODY,
              'mt-5 max-w-83 text-white/78 md:max-w-110 lg:mt-0 lg:w-120 lg:max-w-none lg:shrink-0 lg:text-white/72'
            )}
          >
            {mission.body}
          </p>
        </div>
      </Container>
      <MissionCarousel />
      <Container className={STORY_GUTTER}>
        <Heading as="h3" size="none" variant="story" className={cn(TITLE, 'mt-14 lg:mt-18')}>
          {mission.question}
        </Heading>
      </Container>
    </section>
  );
};
