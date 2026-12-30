import { ArrowLeft, ArrowRight } from 'lucide-react';
import { type KeyboardEvent, type PointerEvent, useRef, useState } from 'react';

import { ContentMedia } from '~/components/common/ContentMedia';
import { STORY_LABEL } from '~/components/content/our-story/styles';
import { OUR_STORY } from '~/content/our-story';
import { cn } from '~/lib/cn';
import { IMAGE_SIZES } from '~/lib/imageSizes';

const { photos } = OUR_STORY.mission;

/** Three rounds of the photos: enough cards that one only wraps around while it is invisible. */
const CARDS = [...photos, ...photos, ...photos];
const REACH = Math.floor(CARDS.length / 2);

/** A touch has to travel this far sideways (px) to count as a swipe. */
const SWIPE_DISTANCE = 40;

const MOVE = 'duration-700 ease-in-out motion-reduce:transition-none';

/** One pose per step from the center; every entry lists the same transform functions, so they interpolate. */
const POSES: Record<number, string> = {
  [-2]: 'opacity-80 [transform:translate3d(-400px,0,-330px)_rotateY(-48deg)] lg:opacity-85 lg:[transform:translate3d(-905px,0,-560px)_rotateY(-44deg)]',
  [-1]: '[transform:translate3d(-214px,0,-150px)_rotateY(-34deg)] lg:[transform:translate3d(-486px,0,-267px)_rotateY(-32deg)]',
  0: '[transform:translate3d(0,0,0)_rotateY(0deg)]',
  1: '[transform:translate3d(214px,0,-150px)_rotateY(34deg)] lg:[transform:translate3d(486px,0,-267px)_rotateY(32deg)]',
  2: 'opacity-80 [transform:translate3d(400px,0,-330px)_rotateY(48deg)] lg:opacity-85 lg:[transform:translate3d(905px,0,-560px)_rotateY(44deg)]',
};
const HIDDEN_LEFT =
  'opacity-0 [transform:translate3d(-590px,0,-500px)_rotateY(-60deg)] lg:[transform:translate3d(-1330px,0,-860px)_rotateY(-56deg)]';
const HIDDEN_RIGHT =
  'opacity-0 [transform:translate3d(590px,0,-500px)_rotateY(60deg)] lg:[transform:translate3d(1330px,0,-860px)_rotateY(56deg)]';

const wrap = (value: number, size: number) => ((value % size) + size) % size;

/** A card's signed distance from the center, the short way round. */
const offsetOf = (card: number, active: number) =>
  wrap(card - active + REACH, CARDS.length) - REACH;

const poseOf = (offset: number) => POSES[offset] ?? (offset < 0 ? HIDDEN_LEFT : HIDDEN_RIGHT);

const ARC =
  'pointer-events-none absolute left-1/2 h-8.5 w-112.5 -translate-x-1/2 overflow-hidden before:absolute before:inset-x-0 before:h-22.5 before:rounded-[50%] before:border before:border-white/16 lg:h-17.5 lg:w-[min(1380px,calc(100%-4rem))] lg:before:h-37.5 lg:before:border-white/14';

const ARROW =
  'bg-story-night/45 lg:bg-field-night/45 grid size-11 cursor-pointer place-items-center rounded-full border border-white/35 outline-none focus-visible:ring-2 focus-visible:ring-white lg:absolute lg:top-99.5 lg:size-14 lg:-translate-y-1/2';

/**
 * The photos on a curved wall, looping. Moves with the arrow buttons, the arrow
 * keys while one of them has focus, or a sideways swipe on touch.
 */
export const MissionCarousel = () => {
  const { mission } = OUR_STORY;
  const [active, setActive] = useState(0);
  const touchStart = useRef<number | null>(null);
  const activePhoto = wrap(active, photos.length);

  const step = (by: 1 | -1) => setActive((current) => wrap(current + by, CARDS.length));

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    step(event.key === 'ArrowRight' ? 1 : -1);
  };

  const onPointerUp = (event: PointerEvent) => {
    if (touchStart.current === null) return;
    const travelled = event.clientX - touchStart.current;
    touchStart.current = null;
    if (Math.abs(travelled) >= SWIPE_DISTANCE) step(travelled < 0 ? 1 : -1);
  };

  return (
    <div role="group" aria-label={mission.label} className="relative mt-11 text-center lg:mt-16">
      <p className={cn(STORY_LABEL, 'text-white/55')}>{mission.galleryLabel}</p>
      <div className="font-story tracking-header mt-2 grid text-[1.375rem] leading-[1.08] font-semibold uppercase lg:mt-2.5 lg:text-2xl lg:tracking-[0.03em]">
        {photos.map((photo, index) => (
          <p
            key={photo.phrase}
            aria-hidden={index !== activePhoto}
            className={cn(
              'col-start-1 row-start-1 transition-opacity',
              MOVE,
              index !== activePhoto && 'opacity-0'
            )}
          >
            {photo.phrase}
          </p>
        ))}
      </div>

      <div
        // `touch-pan-y` keeps vertical scrolling with the page and hands us the sideways moves.
        className="relative mt-7 h-85 touch-pan-y [perspective:800px] lg:mt-9.5 lg:h-155 lg:[perspective:1700px]"
        onPointerDown={(event) => {
          touchStart.current = event.pointerType === 'mouse' ? null : event.clientX;
        }}
        onPointerUp={onPointerUp}
        onPointerCancel={() => {
          touchStart.current = null;
        }}
      >
        <span aria-hidden className={cn(ARC, '-top-3.5 before:top-0 lg:-top-7.5')} />
        <span aria-hidden className={cn(ARC, '-bottom-3.5 before:bottom-0 lg:-bottom-7.5')} />
        {CARDS.map((photo, card) => {
          const offset = offsetOf(card, active);
          return (
            <div
              // The same photo appears three times; the slot is the identity.
              key={`${photo.phrase}-${Math.floor(card / photos.length)}`}
              aria-hidden={offset !== 0}
              data-offset={offset}
              className={cn(
                'rounded-brand absolute top-0 left-1/2 -ml-27.5 h-full w-55 overflow-hidden transition-[transform,opacity] lg:-ml-57.5 lg:w-115',
                MOVE,
                poseOf(offset)
              )}
            >
              <ContentMedia
                media={{ kind: 'image', ...photo.image }}
                sizes={IMAGE_SIZES.storyCard}
                className="absolute inset-0 size-full object-cover"
              />
            </div>
          );
        })}
      </div>

      <div className="mt-7.5 flex items-center justify-between px-5 lg:mt-12.5 lg:justify-center">
        <button
          type="button"
          aria-label={mission.previousLabel}
          onClick={() => step(-1)}
          onKeyDown={onKeyDown}
          className={cn(ARROW, 'lg:left-14')}
        >
          <ArrowLeft aria-hidden className="size-4 lg:size-4.5" strokeWidth={1.26} />
        </button>
        <p aria-live="polite" className={cn(STORY_LABEL, 'flex gap-3.5')}>
          <span className="text-white/50">
            {String(activePhoto + 1).padStart(2, '0')} / {String(photos.length).padStart(2, '0')}
          </span>
          <span>{photos[activePhoto]?.caption}</span>
        </p>
        <button
          type="button"
          aria-label={mission.nextLabel}
          onClick={() => step(1)}
          onKeyDown={onKeyDown}
          className={cn(ARROW, 'lg:right-14')}
        >
          <ArrowRight aria-hidden className="size-4 lg:size-4.5" strokeWidth={1.26} />
        </button>
      </div>
    </div>
  );
};
