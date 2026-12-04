import type { AnimationEvent, ReactNode, RefObject } from 'react';
import { Fragment, useEffect, useLayoutEffect, useRef, useState } from 'react';

import { cn } from '~/lib/cn';

/**
 * Each wrapped line starts 0.18s after the one above it (base delay 0.1s).
 * Also the stagger for a stack of `WipeLine`s: index it by the line's position.
 */
export const LINE_DELAYS = [
  '',
  '[--wipe-delay:0.28s]',
  '[--wipe-delay:0.46s]',
  '[--wipe-delay:0.64s]',
];

const COVER =
  'relative inline-block after:absolute after:inset-0 after:origin-left after:scale-x-0 after:animate-title-wipe-cover after:bg-brand after:[animation-play-state:paused] group-data-in-view/wipe:after:[animation-play-state:running] motion-reduce:after:animate-none';
const TEXT =
  'animate-title-wipe-text [animation-play-state:paused] group-data-in-view/wipe:[animation-play-state:running] motion-reduce:animate-none';

/** True once the element is mostly (60%) in view; it stays true after. */
const useInViewOnce = (ref: RefObject<HTMLElement | null>) => {
  const [isInView, setIsInView] = useState(false);
  useEffect(() => {
    const node = ref.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setIsInView(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setIsInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.6 }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [ref]);
  return isInView;
};

/** Groups the word spans by the line the browser wrapped them onto. */
const measureLines = (root: HTMLElement): Array<string> => {
  const lines: Array<{ top: number; words: Array<string> }> = [];
  root.querySelectorAll<HTMLElement>('[data-word]').forEach((word) => {
    const last = lines.at(-1);
    if (last && Math.abs(word.offsetTop - last.top) < 2) last.words.push(word.textContent ?? '');
    else lines.push({ top: word.offsetTop, words: [word.textContent ?? ''] });
  });
  return lines.map((line) => line.words.join(' '));
};

/**
 * Ember-wipe title reveal: a brand block sweeps over the text's width, then
 * retreats to unveil it (keyframes `title-wipe-*` in tailwind.css). A title
 * that wraps wipes line by line, each line shortly after the one above.
 *
 * Lines: the first render puts each word in a span; a layout effect reads
 * where the browser wrapped them and re-renders one cover per line (a block
 * per line, so the breaks hold). Until the wipe starts, a width change
 * re-measures. Once it has played the title renders as plain text, so later
 * resizes wrap it normally.
 *
 * Timing: the animations are rendered paused and start when the title is
 * mostly in view, so a title below the fold plays when it's reached. While
 * paused, `both` fill holds the 0% frame (text hidden, cover collapsed), so
 * the text never shows before its wipe. Under reduced motion both animations
 * are removed and the base state shows: text visible, cover `scale-x-0`.
 *
 * Structure: the cover is inline-block so the inset-0 `::after` spans exactly
 * the line's width; the text fades on an inner span because opacity on the
 * cover's own element would hide the `::after` with it.
 */
export const TitleWipe = ({ children }: { children: string }) => {
  const ref = useRef<HTMLSpanElement>(null);
  const endedLines = useRef(0);
  const isInView = useInViewOnce(ref);
  const [lines, setLines] = useState<Array<string> | null>(null);
  const [isDone, setIsDone] = useState(false);

  // Measure the natural wrap whenever the word spans are on screen.
  useLayoutEffect(() => {
    if (lines === null && ref.current) setLines(measureLines(ref.current));
  }, [lines]);

  // Until the wipe starts, a width change drops the lines to re-measure.
  useEffect(() => {
    const node = ref.current;
    if (!node || isInView || typeof ResizeObserver === 'undefined') return;
    let width = node.offsetWidth;
    const observer = new ResizeObserver(() => {
      if (node.offsetWidth === width) return;
      width = node.offsetWidth;
      setLines(null);
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [isInView]);

  const handleAnimationEnd = (event: AnimationEvent) => {
    if (event.animationName !== 'title-wipe-text') return;
    endedLines.current += 1;
    if (endedLines.current >= (lines?.length ?? 1)) setIsDone(true);
  };

  if (isDone) return children;

  return (
    <span
      ref={ref}
      data-in-view={isInView || undefined}
      onAnimationEnd={handleAnimationEnd}
      className="group/wipe block"
    >
      {lines === null || lines.length < 2 ? (
        <span className={COVER}>
          <span className={TEXT}>
            {lines === null
              ? children.split(' ').map((word, index) => (
                  <Fragment key={index}>
                    {index > 0 ? ' ' : null}
                    <span data-word>{word}</span>
                  </Fragment>
                ))
              : children}
          </span>
        </span>
      ) : (
        lines.map((line, index) => (
          <Fragment key={index}>
            {/* Keeps the words apart in the accessible name; collapses between blocks. */}
            {index > 0 ? ' ' : null}
            <span className={cn('block', LINE_DELAYS[Math.min(index, LINE_DELAYS.length - 1)])}>
              <span className={COVER}>
                <span className={TEXT}>{line}</span>
              </span>
            </span>
          </Fragment>
        ))
      )}
    </span>
  );
};

/**
 * The same wipe over one line of mixed content (a label and its value), for
 * text that isn't a plain string title. It doesn't measure or wrap: keep the
 * content to one line. Stagger a stack of them by setting `--wipe-delay` on
 * each (`[--wipe-delay:0.28s]`); remount one (a new `key`) to replay it.
 */
export const WipeLine = ({ children, className }: { children: ReactNode; className?: string }) => {
  const ref = useRef<HTMLSpanElement>(null);
  const isInView = useInViewOnce(ref);
  return (
    <span
      ref={ref}
      data-in-view={isInView || undefined}
      className={cn('group/wipe block', className)}
    >
      <span className={COVER}>
        <span className={TEXT}>{children}</span>
      </span>
    </span>
  );
};
