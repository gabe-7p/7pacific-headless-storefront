import { useState } from 'react';

import { Container } from '~/components/common/Container';
import { FounderBio } from '~/components/content/our-story/FounderBio';
import {
  FounderPortrait,
  type PortraitState,
} from '~/components/content/our-story/FounderPortrait';
import { FounderQuestions } from '~/components/content/our-story/FounderQuestions';
import { FounderSwitch } from '~/components/content/our-story/FounderSwitch';
import { STORY_LABEL } from '~/components/content/our-story/styles';
import { type FounderKey, OUR_STORY } from '~/content/our-story';
import { cn } from '~/lib/cn';

const { people } = OUR_STORY.founders;

const stateOf = (key: FounderKey, open: FounderKey | null): PortraitState => {
  if (open === null) return 'closed';
  return open === key ? 'open' : 'strip';
};

/** From `lg`: two portraits that part to show the open founder's panel, with their bio below. */
export const FoundersDesktop = ({
  open,
  onOpenChange,
}: {
  open: FounderKey | null;
  onOpenChange: (key: FounderKey | null) => void;
}) => {
  // Whose words the panel holds. It outlives `open`, so they stay put while it closes.
  const [shown, setShown] = useState<FounderKey>(open ?? 'gabe');
  if (open !== null && open !== shown) setShown(open);
  const founder = people[shown];
  const isClosed = open === null;
  const toggle = (key: FounderKey) => onOpenChange(open === key ? null : key);

  return (
    <div className="mt-16 hidden lg:block">
      <div className="@container flex h-155 overflow-hidden">
        <FounderPortrait
          founder={people.gabe}
          state={stateOf('gabe', open)}
          onToggle={() => toggle('gabe')}
        />
        <div
          inert={isClosed}
          className="bg-field-night relative min-w-0 flex-1 overflow-hidden text-white"
        >
          {/* Laid out at the open width from the start, so the text never rewraps as the panel grows. */}
          <div className="absolute inset-y-0 left-0 flex w-[calc(66.65cqw-98px)] flex-col justify-between px-14 py-12">
            <div>
              <p className={cn(STORY_LABEL, 'mb-3 text-white/50')}>
                {OUR_STORY.founders.panelLabel}
              </p>
              <FounderSwitch selected={shown} onSelect={onOpenChange} />
            </div>
            <FounderQuestions founder={founder} />
          </div>
        </div>
        <FounderPortrait
          founder={people.christine}
          state={stateOf('christine', open)}
          onToggle={() => toggle('christine')}
        />
      </div>
      <div
        inert={isClosed}
        className={cn(
          'grid transition-[grid-template-rows] duration-500 ease-in-out motion-reduce:transition-none',
          isClosed ? 'grid-rows-[0fr]' : 'grid-rows-[1fr]'
        )}
      >
        <div className="min-h-0 overflow-hidden">
          <Container className="pt-18">
            <FounderBio founder={founder} />
          </Container>
        </div>
      </div>
    </div>
  );
};
