import {
  type KeyboardEvent,
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react';

import { Image } from '~/components/common/Image';
import { SpecLine } from '~/components/common/SpecLine';
import { type AthleteCardContent, CARD_COPY } from '~/content/athlete-cards';
import { cn } from '~/lib/cn';

import type { CardControlsApi } from './CardRig';
import { usePrefersReducedMotion } from './usePrefersReducedMotion';
import { useStageActivity } from './useStageActivity';

/**
 * The 3D graded athlete card. Server-rendered as a sized stage holding the
 * card's still (`card.still`); in the browser, once WebGL is confirmed, the
 * three.js scene loads as its own chunk and fades in over the still. The
 * import sits behind `import.meta.env.SSR`, so the server build never sees
 * three, and pages without a card never download it.
 */
const AthleteCardScene = import.meta.env.SSR
  ? null
  : lazy(() =>
      import('./AthleteCardScene.client').then((module) => ({ default: module.AthleteCardScene }))
    );

const hasWebGL = () => {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(canvas.getContext('webgl2') ?? canvas.getContext('webgl'));
  } catch {
    return false;
  }
};

/** One arrow press turns the card as a drag of this many pixels would (~0.2 rad). */
const KEY_TURN_PX = 26;
const KEY_TURNS: Record<string, [number, number]> = {
  ArrowLeft: [-KEY_TURN_PX, 0],
  ArrowRight: [KEY_TURN_PX, 0],
  ArrowUp: [0, -KEY_TURN_PX],
  ArrowDown: [0, KEY_TURN_PX],
};
/** Each half of the reduced-motion crossfade flip; matches `duration-200` below. */
const CROSSFADE_MS = 200;

export const AthleteCard = ({
  card,
  className,
}: {
  card: AthleteCardContent;
  className?: string;
}) => {
  const stageRef = useRef<HTMLDivElement>(null);
  const descriptionId = useId();
  const isActive = useStageActivity(stageRef);
  const [canRender3d, setCanRender3d] = useState(false);
  const [isSceneReady, setIsSceneReady] = useState(false);
  const handleReady = useCallback(() => setIsSceneReady(true), []);

  const isReducedMotion = usePrefersReducedMotion();
  const controlsRef = useRef<CardControlsApi | null>(null);
  const [isCrossfading, setIsCrossfading] = useState(false);
  const crossfadeTimer = useRef<number | undefined>(undefined);

  useEffect(() => setCanRender3d(hasWebGL()), []);
  useEffect(() => () => window.clearTimeout(crossfadeTimer.current), []);

  /** The reduced-motion flip: fade the stage out, swap sides, fade back in. */
  const handleCrossfade = useCallback((swap: () => void) => {
    setIsCrossfading(true);
    window.clearTimeout(crossfadeTimer.current);
    crossfadeTimer.current = window.setTimeout(() => {
      swap();
      setIsCrossfading(false);
    }, CROSSFADE_MS);
  }, []);

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const controls = controlsRef.current;
    if (!controls || event.target !== event.currentTarget) return;
    const turn = KEY_TURNS[event.key];
    if (turn) {
      event.preventDefault();
      controls.nudge(...turn);
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      controls.flip();
    }
  };

  return (
    // The stage is one focusable widget: arrows turn the card, Enter/Space flip it.
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- a 3D widget driven by the keyboard; its keys are described in aria-describedby
    <div
      ref={stageRef}
      role="group"
      // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- the stage must take focus for the arrow keys and Enter to reach the card
      tabIndex={0}
      onKeyDown={handleKeyDown}
      aria-roledescription={CARD_COPY.stageRole}
      aria-label={CARD_COPY.stageLabel(card.displayName)}
      aria-describedby={descriptionId}
      className={cn(
        // Phones: ~80% of the viewport, so the page still scrolls by swiping
        // below the stage. md and up: the whole first screen under the
        // signing page's top bar (header height; no announcement there).
        // (One-off sizes for this stage.)
        'bg-field-night relative h-[80svh] max-h-[80rem] min-h-[32rem] w-full overflow-hidden md:h-[calc(100svh-var(--header-h))] md:min-h-[40rem]',
        'focus-visible:outline-ink-night outline-none focus-visible:outline-2 focus-visible:-outline-offset-4',
        className
      )}
    >
      <p id={descriptionId} className="sr-only">
        {CARD_COPY.stageDescription(card)}
      </p>

      {card.still && (
        <div
          className={cn(
            'absolute inset-0 flex items-center justify-center p-6 transition-opacity duration-500 ease-(--ease-brand)',
            isSceneReady && 'opacity-0'
          )}
        >
          <Image
            src={card.still.src}
            width={card.still.width}
            height={card.still.height}
            alt=""
            loading="eager"
            className="h-full w-auto max-w-full object-contain"
          />
        </div>
      )}

      {AthleteCardScene && canRender3d && (
        <div
          className={cn(
            'absolute inset-0 opacity-0 transition-opacity duration-500 ease-(--ease-brand)',
            isSceneReady && 'opacity-100'
          )}
        >
          {/* Only the canvas claims touches (touch-none) and blocks the iOS
              long-press callout; the page scrolls from anywhere else. */}
          <div
            className={cn(
              'absolute inset-0 cursor-grab touch-none transition-opacity duration-200 select-none [-webkit-touch-callout:none] active:cursor-grabbing',
              isCrossfading && 'opacity-0'
            )}
          >
            <Suspense fallback={null}>
              <AthleteCardScene
                card={card}
                isActive={isActive}
                onReady={handleReady}
                apiRef={controlsRef}
                isReducedMotion={isReducedMotion}
                onCrossfade={handleCrossfade}
              />
            </Suspense>
          </div>
          <SpecLine
            size="strip"
            className="text-support-night pointer-events-none absolute inset-x-0 bottom-4 text-center"
          >
            <span aria-hidden>{CARD_COPY.hint}</span>
          </SpecLine>
        </div>
      )}
    </div>
  );
};
