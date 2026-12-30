import { Container } from '~/components/common/Container';
import { Heading } from '~/components/common/Heading';
import { ChapterLabel } from '~/components/content/our-story/ChapterLabel';
import { MissionCarousel } from '~/components/content/our-story/MissionCarousel';
import { STORY_BODY, STORY_GUTTER } from '~/components/content/our-story/styles';
import { OUR_STORY } from '~/content/our-story';
import { cn } from '~/lib/cn';

export const Mission = () => {
  const { mission } = OUR_STORY;
  return (
    <section className="bg-story-night lg:bg-field-night overflow-hidden pt-12 pb-14 text-white lg:py-24">
      <Container className={STORY_GUTTER}>
        <ChapterLabel number={mission.number} title={mission.label} />
        <div className="mt-5 lg:flex lg:items-start lg:justify-between lg:gap-10">
          <Heading
            size="none"
            variant="story"
            className="tracking-header lg:tracking-normal max-w-85 text-[1.75rem] md:max-w-140 lg:text-[2.5rem]"
          >
            {mission.title}
          </Heading>
          <div className={cn(STORY_BODY, 'mt-5 max-w-83 md:max-w-110 lg:mt-0 lg:w-85 lg:shrink-0')}>
            <p className="text-white/78 lg:text-white/72">{mission.body}</p>
            <p className="mt-3 lg:mt-5">{mission.question}</p>
          </div>
        </div>
      </Container>
      <MissionCarousel />
    </section>
  );
};
