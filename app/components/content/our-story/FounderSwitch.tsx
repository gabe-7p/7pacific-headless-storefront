import { STORY_LABEL } from '~/components/content/our-story/styles';
import { type FounderKey, OUR_STORY } from '~/content/our-story';
import { cn } from '~/lib/cn';

const { people, switchLabel } = OUR_STORY.founders;

/** The two-way Gabe / Christine switch at the top of a founder's panel. */
export const FounderSwitch = ({
  selected,
  onSelect,
}: {
  selected: FounderKey;
  onSelect: (key: FounderKey) => void;
}) => (
  <div className="flex items-center gap-3.5">
    <div role="group" aria-label={switchLabel} className="rounded-brand flex bg-white/10 p-0.5">
      {[people.gabe, people.christine].map((founder) => (
        <button
          key={founder.key}
          type="button"
          aria-pressed={founder.key === selected}
          onClick={() => onSelect(founder.key)}
          className={cn(
            // `after` widens the 20px tab to a comfortable touch target.
            'font-story relative flex h-5 cursor-pointer items-center gap-0.5 rounded-[1px] px-2 text-xs leading-4 font-medium tracking-spec uppercase outline-none after:absolute after:inset-x-0 after:-inset-y-3 focus-visible:ring-2 focus-visible:ring-white',
            founder.key === selected ? 'bg-story-tab text-ink' : 'text-white'
          )}
        >
          {founder.firstName}
          <span aria-hidden className="self-start text-[0.3125rem] leading-3 font-light">
            {founder.number}
          </span>
        </button>
      ))}
    </div>
    <span aria-hidden className={cn(STORY_LABEL, 'text-white/50')}>
      {switchLabel}
    </span>
  </div>
);
