import { useEffect, useRef } from 'react';

import { usePrefersReducedMotion } from '~/components/common/usePrefersReducedMotion';
import { useStageActivity } from '~/components/common/useStageActivity';
import { FOOTER_LOOP } from '~/content/footer';

import type { FooterDither } from './footerDither.client';

/** Every knob of the effect. Colours are CSS variables, set in styles/tailwind.css. */
const SETTINGS = {
  /** Side of one square dot, in CSS pixels (rounded to whole device pixels). */
  dotSize: 2,
  backgroundColor: '--color-footer',
  dotColor: '--footer-dot',
  trailColor: '--footer-trail',
  /** Reach of the cursor trail from the pointer, in CSS pixels. */
  trailRadius: 48,
  /** Seconds for a full-strength trail to disappear. */
  fadeSeconds: 0.95,
  /** Most of the grid the trail may fill, 0–1. */
  trailDensity: 7 / 16,
  /** How strong the trail stays while the pointer is over text, links or fields, 0–1. */
  trailOverText: 0.2,
  /** Added to the video's luminance (−1 to 1), then contrast is applied around mid-grey. */
  videoBrightness: 0,
  videoContrast: 1,
  /** Most of the grid the video may fill, 0–1. Keep it low: this is what keeps text readable. */
  videoDensity: 6 / 16,
  /** Which part of the video survives the crop: 0 is its top or left edge, 1 its bottom or right. */
  videoFocus: { x: 0.4, y: 0.42 },
};

export type FooterDitherSettings = typeof SETTINGS;

/**
 * The footer's background: a slow video drawn as an ordered dither, with a
 * trail of light dots behind the mouse. Place it as a direct child of the
 * (relative, isolated) footer, which is also what the trail listens to.
 *
 * What the server renders is a still, already dithered. The WebGL engine loads
 * when the footer is half a viewport away and fades in over the still once it
 * has drawn a video frame. Reduced motion never loads it, and without WebGL or
 * autoplay it removes itself, so the still is the fallback for everything.
 */
export const FooterDitherBackground = () => {
  const stageRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<FooterDither | null>(null);
  const isReducedMotion = usePrefersReducedMotion();
  const isActive = useStageActivity(stageRef);
  const isActiveRef = useRef(isActive);

  useEffect(() => {
    isActiveRef.current = isActive;
    engineRef.current?.setActive(isActive);
  }, [isActive]);

  useEffect(() => {
    const stage = stageRef.current;
    const footer = stage?.parentElement;
    if (!stage || !footer || isReducedMotion) return;

    let isCancelled = false;
    const start = async () => {
      // Effects never run on the server; this lets the build drop the engine from its bundle.
      if (import.meta.env.SSR) return;
      const { createFooterDither } = await import('./footerDither.client');
      if (isCancelled) return;
      engineRef.current = createFooterDither({
        stage,
        pointerTarget: footer,
        videoSrc: FOOTER_LOOP.src,
        settings: SETTINGS,
      });
      engineRef.current?.setActive(isActiveRef.current);
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        observer.disconnect();
        // A failed chunk download leaves the still in place.
        start().catch(() => undefined);
      },
      { rootMargin: '50% 0px' }
    );
    observer.observe(stage);

    return () => {
      isCancelled = true;
      observer.disconnect();
      engineRef.current?.destroy();
      engineRef.current = null;
    };
  }, [isReducedMotion]);

  return (
    <div ref={stageRef} aria-hidden className="pointer-events-none absolute inset-0 -z-10">
      {/* One image pixel per dot, shown at exactly 2x (1280 → 2560px): any
          other size would blur the grid. */}
      <div className="absolute inset-0 bg-[url(/footer-dither.png)] bg-[length:2560px_auto] bg-center bg-no-repeat [image-rendering:pixelated]" />
    </div>
  );
};
