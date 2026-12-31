import { useId, useState } from 'react';

import { ContentMedia } from '~/components/common/ContentMedia';
import { GridMark } from '~/components/content/our-story/GridMark';
import { STORY_BODY, STORY_LABEL } from '~/components/content/our-story/styles';
import { type Feeling, OUR_STORY } from '~/content/our-story';
import { cn } from '~/lib/cn';
import { IMAGE_SIZES } from '~/lib/imageSizes';

const NOTE_LABEL = cn(STORY_LABEL, 'text-white/55');
const NOTE_TEXT = cn(STORY_BODY, 'text-white/92 lg:mt-3 lg:text-[0.8125rem]');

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
            'transition-colors group-hover/feeling:text-white group-data-open/feeling:text-white',
            MOVE
          )}
        >
          {number(index)}
        </span>
        <span className={cn(NOTE_TEXT, 'block')}>{feeling.text}</span>
      </button>
    </li>
  );
};

/**
 * The feelings below `lg`: a tap opens a line's photo under it, one at a time. The
 * list hangs from the bottom of the chapter, so an opening line slides up. The photo
 * sits at the bottom of its row, so it holds still while the row uncovers it.
 */
const FeelingsMobile = () => {
  const { feelings } = OUR_STORY.why;
  const [open, setOpen] = useState<number | null>(null);
  const id = useId();
  return (
    <ol className="space-y-6 lg:hidden">
      {feelings.map(({ text, image, focus }, index) => {
        const isOpen = open === index;
        return (
          <li key={text} className="relative border-t border-white/28">
            <span
              aria-hidden
              className={cn(
                'absolute inset-x-0 -top-px h-px origin-left bg-white transition-transform',
                MOVE,
                !isOpen && 'scale-x-0'
              )}
            />
            {/* `after` stretches the target over the photo, so tapping that closes it too. */}
            <button
              type="button"
              aria-expanded={isOpen}
              aria-controls={`${id}-${index}`}
              onClick={() => setOpen(isOpen ? null : index)}
              className="block w-full cursor-pointer pt-3.5 text-left after:absolute after:inset-0 after:z-1"
            >
              <span className="flex items-center justify-between">
                <span className={NOTE_LABEL}>{number(index)}</span>
                <GridMark
                  className={cn(
                    'after:transition-opacity after:duration-500',
                    isOpen && 'after:opacity-0'
                  )}
                />
              </span>
              <span className={cn(NOTE_TEXT, 'mt-2 block')}>{text}</span>
            </button>
            <div
              id={`${id}-${index}`}
              inert={!isOpen}
              className={cn(
                'grid transition-[grid-template-rows]',
                MOVE,
                isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
              )}
            >
              <div className="flex min-h-0 flex-col justify-end overflow-hidden">
                <div className="rounded-brand relative mt-3.5 aspect-7/4 w-full shrink-0 overflow-hidden md:w-87.5">
                  {/* The first tap loads all three, so the other two open without a wait. */}
                  <ContentMedia
                    media={{ kind: 'image', ...image }}
                    sizes={IMAGE_SIZES.storyFeeling}
                    eager={open !== null}
                    className={cn('absolute inset-0 size-full object-cover', focus)}
                  />
                </div>
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
};

/** The three feelings: a tap-to-open list on phones, hover reveals from `lg`. */
export const Feelings = () => (
  <>
    <FeelingsMobile />
    <ol className="hidden lg:grid lg:grid-cols-3 lg:gap-x-8">
      {OUR_STORY.why.feelings.map((feeling, index) => (
        <FeelingReveal key={feeling.text} feeling={feeling} index={index} />
      ))}
    </ol>
  </>
);
