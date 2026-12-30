import { Heading } from '~/components/common/Heading';
import { TextLink } from '~/components/common/TextLink';
import { GridMark } from '~/components/content/our-story/GridMark';
import { STORY_LABEL } from '~/components/content/our-story/styles';
import { TrainingVideo } from '~/components/content/our-story/TrainingVideo';
import { type Founder, OUR_STORY } from '~/content/our-story';
import { cn } from '~/lib/cn';

/**
 * The row under an open panel on desktop: clip, bio, record. Christine's row runs
 * the other way round, clip last. Without a clip the other two share the row.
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
        <p className="mt-6.5 max-w-95 text-[0.9375rem] leading-[1.65]">{founder.bio}</p>
      </div>
      <div>
        <div className="text-story-label flex items-center justify-between">
          <p className={STORY_LABEL}>{OUR_STORY.founders.recordLabel}</p>
          <GridMark className="text-story-label" />
        </div>
        <dl className="mt-4.5">
          {founder.record.map(({ label, value }) => (
            <div
              key={label}
              className="border-story-line flex min-h-11.25 items-center justify-between gap-4 border-t"
            >
              <dt className={cn(STORY_LABEL, 'text-story-label')}>{label}</dt>
              <dd className="text-right text-[0.8125rem] font-medium">{value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
};
