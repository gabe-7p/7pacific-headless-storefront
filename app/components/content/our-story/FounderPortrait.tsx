import { ArrowLeft, ArrowRight, Minus } from 'lucide-react';

import { ContentMedia } from '~/components/common/ContentMedia';
import { CtaLabel } from '~/components/common/Cta';
import { Heading } from '~/components/common/Heading';
import { GridMark } from '~/components/content/our-story/GridMark';
import { STORY_LABEL } from '~/components/content/our-story/styles';
import type { Founder } from '~/content/our-story';
import { cn } from '~/lib/cn';
import { IMAGE_SIZES } from '~/lib/imageSizes';

/** Half the band while nobody is open, a third when this founder is, a 98px strip when the other is. */
export type PortraitState = 'closed' | 'open' | 'strip';

const WIDTHS: Record<PortraitState, string> = {
  closed: 'w-1/2',
  open: 'w-[33.35%]',
  strip: 'w-24.5',
};

const FADE = 'transition-opacity duration-500 ease-in-out motion-reduce:transition-none';
const CHIP =
  'rounded-brand text-ink absolute bottom-8 flex h-9.5 items-center justify-center bg-white';

/**
 * One founder's portrait on desktop. The whole portrait is the button: it opens
 * its panel, closes it when open, and switches to this founder from the strip.
 */
export const FounderPortrait = ({
  founder,
  state,
  onToggle,
}: {
  founder: Founder;
  state: PortraitState;
  onToggle: () => void;
}) => {
  const isStrip = state === 'strip';
  const StripArrow = founder.key === 'gabe' ? ArrowLeft : ArrowRight;
  return (
    <div
      className={cn(
        'bg-story-slate relative h-full shrink-0 overflow-hidden text-white transition-[width] duration-500 ease-in-out motion-reduce:transition-none',
        WIDTHS[state]
      )}
    >
      {founder.portrait && (
        // A 930px frame held 75px right of center at every width, so opening crops
        // the photo instead of rescaling it; past 1560px it grows to keep covering.
        <div className="absolute inset-y-0 left-1/2 w-[max(930px,calc(100%+150px))] translate-x-[calc(-50%+75px)]">
          <ContentMedia
            media={{ kind: 'image', ...founder.portrait }}
            sizes={IMAGE_SIZES.storyPortrait}
            className="absolute inset-0 size-full object-cover object-[50%_20%]"
          />
        </div>
      )}
      <div
        aria-hidden
        className="from-ink/55 absolute inset-x-0 top-0 h-40 bg-linear-to-b to-transparent"
      />
      <div
        aria-hidden
        className="from-ink/80 absolute inset-x-0 bottom-0 h-55 bg-linear-to-t to-transparent"
      />
      <div
        aria-hidden
        className={cn('bg-ink/55 absolute inset-0', FADE, !isStrip && 'opacity-0')}
      />

      <div aria-hidden={isStrip} className={cn('absolute inset-0', FADE, isStrip && 'opacity-0')}>
        <p
          className={cn(
            STORY_LABEL,
            'absolute top-8 left-8 flex items-center gap-3 whitespace-nowrap text-white/75'
          )}
        >
          <GridMark />
          Founder {founder.number}
        </p>
        <div className="absolute bottom-8 left-8 whitespace-nowrap">
          <Heading
            as="h3"
            size="none"
            variant="story"
            className="text-xl leading-none tracking-[0.02em] xl:text-[1.75rem]"
          >
            {founder.name}
          </Heading>
          <p className={cn(STORY_LABEL, 'mt-2 text-white/75')}>{founder.role}</p>
        </div>
      </div>
      <div
        aria-hidden
        className={cn(
          'absolute inset-0 flex items-center justify-center',
          FADE,
          !isStrip && 'opacity-0'
        )}
      >
        <GridMark className="absolute top-8" />
        <span
          className={cn(STORY_LABEL, 'rotate-180 whitespace-nowrap [writing-mode:vertical-rl]')}
        >
          {founder.name}
        </span>
      </div>

      <button
        type="button"
        aria-label={state === 'open' ? `Close ${founder.firstName}` : `Ask ${founder.firstName}`}
        aria-expanded={state === 'open'}
        onClick={onToggle}
        className="group/cta absolute inset-0 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-inset"
      >
        {state === 'closed' && (
          // The site's CTA label on the white chip. The slide is the 12px arrow plus the 10px gap.
          <span
            className={cn(
              CHIP,
              STORY_LABEL,
              'right-8 gap-2.5 px-3.5 [--cta-slide:--spacing(5.5)] [&_svg]:size-3'
            )}
          >
            <CtaLabel>Ask {founder.firstName}</CtaLabel>
          </span>
        )}
        {state === 'open' && (
          <span className={cn(CHIP, 'right-8 w-9.5')}>
            <Minus aria-hidden className="size-3" strokeWidth={1.5} />
          </span>
        )}
        {isStrip && (
          <span className={cn(CHIP, 'left-7.5 w-9.5')}>
            <StripArrow aria-hidden className="size-3" strokeWidth={1.5} />
          </span>
        )}
      </button>
    </div>
  );
};
