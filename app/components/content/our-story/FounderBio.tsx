import { Heading } from '~/components/common/Heading';
import { TextLink } from '~/components/common/TextLink';
import { GridMark } from '~/components/content/our-story/GridMark';
import { STORY_LABEL } from '~/components/content/our-story/styles';
import { TrainingVideo } from '~/components/content/our-story/TrainingVideo';
import { type Founder, OUR_STORY } from '~/content/our-story';
import { cn } from '~/lib/cn';

/**
 * The row under an open panel on desktop: clip, name, bio. Christine's row puts
 * the clip last. Without a clip the other two share the row.
 */
export const FounderBio = ({ founder }: { founder: Founder }) => {
  const { training } = founder;
  const isMirrored = founder.key === 'christine';
  return (
    <div
      className={cn(
        'grid items-start gap-x-17.5',
        !training && 'grid-cols-[minmax(0,1fr)_minmax(0,443px)]',
        training &&
          (isMirrored
            ? 'grid-cols-[minmax(0,406fr)_minmax(0,469fr)_minmax(0,315fr)]'
            : 'grid-cols-[minmax(0,341fr)_minmax(0,406fr)_minmax(0,443fr)]')
      )}
    >
      {training && (
        <div className={cn('max-w-78.75', isMirrored && 'order-last')}>
          <TrainingVideo training={training} className="w-full" />
          {training.instagramUrl && (
            <TextLink href={training.instagramUrl} className="mt-3 text-xs">
              {OUR_STORY.founders.instagramLabel}
            </TextLink>
          )}
        </div>
      )}
      <div>
        <p className={cn(STORY_LABEL, 'text-story-label')}>{founder.role}</p>
        <Heading as="h3" size="none" variant="story" className="mt-4.5 text-[2.5rem] leading-none">
          {founder.name}
        </Heading>
      </div>
      <div>
        <GridMark className="text-story-label ml-auto" />
        <p className="mt-5.5 text-lg leading-[1.65]">{founder.bio}</p>
      </div>
    </div>
  );
};
