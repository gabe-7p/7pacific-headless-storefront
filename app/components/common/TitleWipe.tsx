import { useEffect, useRef, useState } from 'react';

/**
 * Ember-wipe title reveal: a brand block sweeps over the text's width, then
 * retreats to unveil it (keyframes `title-wipe-*` in tailwind.css).
 *
 * The animations are rendered paused and start when the title is mostly in
 * view, so a title below the fold plays when it's reached rather than finishing
 * unseen during page load. While paused, `both` fill holds the 0% frame (text
 * hidden, cover collapsed), so the text never shows before its wipe. Under
 * reduced motion both animations are removed and the base state shows: text
 * visible, cover `scale-x-0`.
 *
 * The outer span is inline-block so the inset-0 cover spans exactly the text
 * width; the text fades on an inner span because opacity on the cover's own
 * element would hide the ::after cover with it.
 */
export const TitleWipe = ({ children }: { children: string }) => {
  const ref = useRef<HTMLSpanElement>(null);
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
  }, []);

  return (
    <span
      ref={ref}
      data-in-view={isInView || undefined}
      className="group/wipe relative inline-block after:absolute after:inset-0 after:origin-left after:scale-x-0 after:animate-title-wipe-cover after:bg-brand after:[animation-play-state:paused] data-in-view:after:[animation-play-state:running] motion-reduce:after:animate-none"
    >
      <span className="animate-title-wipe-text [animation-play-state:paused] group-data-in-view/wipe:[animation-play-state:running] motion-reduce:animate-none">
        {children}
      </span>
    </span>
  );
};
