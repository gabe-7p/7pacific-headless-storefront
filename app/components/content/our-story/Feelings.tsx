import { useState } from 'react';

import { ContentMedia } from '~/components/common/ContentMedia';
import { GridMark } from '~/components/content/our-story/GridMark';
import { STORY_BODY, STORY_LABEL } from '~/components/content/our-story/styles';
import { type Feeling, OUR_STORY } from '~/content/our-story';
import { cn } from '~/lib/cn';
import { IMAGE_SIZES } from '~/lib/imageSizes';

export const NOTE = 'border-t border-white/25 py-3.5 lg:border-white/28 lg:pb-0';
export const NOTE_LABEL = cn(STORY_LABEL, 'text-white/55');
export const NOTE_TEXT = cn(STORY_BODY, 'text-white/92 lg:mt-3 lg:text-[0.8125rem]');

const number = (index: number) => String(index + 1).padStart(2, '0');

/** Figma's smart-animate: 0.5s of the CSS `ease-in-out` curve, which is not Tailwind's `ease-in-out`. */
const MOVE = 'duration-500 ease-[ease-in-out] motion-reduce:transition-none';

/**
 * One feeling from `lg`: the line slides up and its photo opens underneath.
 * A mouse opens it by hovering (CSS), a tap or the keyboard by pressing it.
 * The photo holds still while the clip uncovers it from the bottom edge.
 */
const FeelingReveal = ({ feeling, index }: { feeling: Feeling; index: number }) => {
  const [open, setOpen] = useState(false);
  return (
    <li
      data-open={open || undefined}
      onMouseLeave={() => setOpen(false)}
      className="group/feeling relative"
    >
      {/* 176px: the photo plus the gap above it, so the pointer can cross the gap. */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-44 group-hover/feeling:pointer-events-auto group-data-open/feeling:pointer-events-auto">
        <div
          className={cn(
            'rounded-brand absolute inset-x-0 bottom-0 h-40 overflow-hidden transition-[clip-path] [clip-path:inset(100%_0_0_0)] group-hover/feeling:[clip-path:inset(0)] group-data-open/feeling:[clip-path:inset(0)]',
            MOVE
          )}
        >
          <ContentMedia
            media={{ kind: 'image', ...feeling.image }}
            sizes={IMAGE_SIZES.storyFeeling}
            className={cn('absolute inset-0 size-full object-cover', feeling.focus)}
          />
        </div>
      </div>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        className={cn(
          'relative flex size-full cursor-pointer flex-col border-t border-white/28 pt-3.5 text-left transition-transform group-hover/feeling:-translate-y-44 group-data-open/feeling:-translate-y-44',
          MOVE
        )}
      >
        <span
          aria-hidden
          className={cn(
            'absolute inset-x-0 -top-px h-px origin-left scale-x-0 bg-white transition-transform group-hover/feeling:scale-x-100 group-data-open/feeling:scale-x-100',
            MOVE
          )}
        />
        {/* The number goes white when open: the third line slides up over the athlete's sleeve. */}
        <span
          className={cn(
            NOTE_LABEL,
            'flex items-center justify-between transition-colors group-hover/feeling:text-white group-data-open/feeling:text-white',
            MOVE
          )}
        >
          {number(index)}
          <span
            aria-hidden
            className={cn(
              'flex items-center gap-2 text-white transition-opacity group-hover/feeling:opacity-0 group-data-open/feeling:opacity-0',
              MOVE
            )}
          >
            <span className="pointer-coarse:hidden">{OUR_STORY.why.hint.hover}</span>
            <span className="hidden pointer-coarse:inline">{OUR_STORY.why.hint.tap}</span>
            <GridMark className="text-white" />
          </span>
        </span>
        <span className={cn(NOTE_TEXT, 'block')}>{feeling.text}</span>
      </button>
    </li>
  );
};

/** The three feelings: plain numbered lines on phones, photo reveals from `lg`. */
export const Feelings = () => {
  const { feelings } = OUR_STORY.why;
  return (
    <>
      <ol className="lg:hidden">
        {feelings.map(({ text }, index) => (
          <li key={text} className={cn(NOTE, 'grid grid-cols-[2.125rem_1fr]')}>
            <span className={cn(NOTE_LABEL, 'pt-1')}>{number(index)}</span>
            <p className={NOTE_TEXT}>{text}</p>
          </li>
        ))}
      </ol>
      <ol className="hidden lg:grid lg:grid-cols-3 lg:gap-x-8">
        {feelings.map((feeling, index) => (
          <FeelingReveal key={feeling.text} feeling={feeling} index={index} />
        ))}
      </ol>
    </>
  );
};
