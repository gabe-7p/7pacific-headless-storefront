import { ContentMedia } from '~/components/common/ContentMedia';
import { Heading } from '~/components/common/Heading';
import { TextLink } from '~/components/common/TextLink';
import { FounderQuestions } from '~/components/content/our-story/FounderQuestions';
import { FounderSwitch } from '~/components/content/our-story/FounderSwitch';
import { GridMark } from '~/components/content/our-story/GridMark';
import { STORY_BODY, STORY_LABEL } from '~/components/content/our-story/styles';
import { TrainingVideo } from '~/components/content/our-story/TrainingVideo';
import { type FounderKey, OUR_STORY } from '~/content/our-story';
import { cn } from '~/lib/cn';
import { IMAGE_SIZES } from '~/lib/imageSizes';

const { people, instagramLabel } = OUR_STORY.founders;

/** Below `lg`: the portraits side by side as a picker, the chosen founder's panel stacked under them. */
export const FoundersMobile = ({
  selected,
  onSelect,
}: {
  selected: FounderKey;
  onSelect: (key: FounderKey) => void;
}) => {
  const founder = people[selected];
  return (
    <div className="bg-field-night mt-8 text-white lg:hidden">
      <div className="grid h-75 grid-cols-2">
        {[people.gabe, people.christine].map((person) => {
          const isSelected = person.key === selected;
          return (
            <button
              key={person.key}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onSelect(person.key)}
              className="bg-story-slate relative cursor-pointer overflow-hidden text-left outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-inset"
            >
              {person.portrait && (
                <ContentMedia
                  media={{ kind: 'image', ...person.portrait, alt: '' }}
                  sizes={IMAGE_SIZES.storyPortrait}
                  className="absolute inset-0 size-full object-cover object-[45%_20%]"
                />
              )}
              <span
                aria-hidden
                className="from-ink/55 absolute inset-x-0 top-0 h-20 bg-linear-to-b to-transparent"
              />
              <span
                aria-hidden
                className="from-story-night/82 absolute inset-x-0 bottom-0 h-42.5 bg-linear-to-t to-transparent"
              />
              <span
                aria-hidden
                className={cn(
                  'bg-story-night/35 absolute inset-0 transition-opacity duration-500 ease-in-out motion-reduce:transition-none',
                  isSelected && 'opacity-0'
                )}
              />
              <span
                className={cn(
                  STORY_LABEL,
                  'absolute top-3.5 left-3.5 flex items-center gap-2 text-white/75'
                )}
              >
                <GridMark />
                Founder {person.number}
              </span>
              <span className="absolute inset-x-3.5 bottom-4">
                <span className="font-story tracking-header block text-[1.0625rem] leading-[1.08] font-semibold uppercase">
                  {person.name}
                </span>
                <span className={cn(STORY_LABEL, 'mt-1.5 block text-white/75')}>{person.role}</span>
              </span>
              {isSelected && (
                <span aria-hidden className="absolute inset-x-0 bottom-0 h-0.75 bg-white" />
              )}
            </button>
          );
        })}
      </div>

      <div className="px-5 pt-6 pb-11">
        <FounderSwitch selected={selected} onSelect={onSelect} />
        <div className="mt-5">
          <FounderQuestions founder={founder} />
        </div>
        <div className="flex gap-4 border-t border-white/20 pt-6">
          {founder.training && (
            <div className="w-33 shrink-0">
              <TrainingVideo key={founder.key} training={founder.training} className="w-full" />
              {founder.training.instagramUrl && (
                <TextLink
                  href={founder.training.instagramUrl}
                  className="mt-2 text-xs text-white/76 hover:text-white"
                >
                  {instagramLabel}
                </TextLink>
              )}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <p className={cn(STORY_LABEL, 'text-white/55')}>{founder.role}</p>
            <Heading
              as="h3"
              size="none"
              variant="story"
              className="tracking-header mt-1.5 text-xl leading-[1.08]"
            >
              {founder.name}
            </Heading>
            <dl className="mt-3.5">
              {founder.record.map(({ label, value }) => (
                <div key={label} className="border-t border-white/20 py-2.5">
                  <dt className={cn(STORY_LABEL, 'text-white/55')}>{label}</dt>
                  <dd className="mt-1 text-xs">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
        <p className={cn(STORY_BODY, 'mt-6 text-white/76 md:max-w-150')}>{founder.bio}</p>
      </div>
    </div>
  );
};
