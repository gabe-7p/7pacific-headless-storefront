import { ArrowDown } from 'lucide-react';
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

import { SpecLine } from '~/components/common/SpecLine';
import { usePrefersReducedMotion } from '~/components/common/usePrefersReducedMotion';
import { useStageActivity } from '~/components/common/useStageActivity';
import { type AthleteCardContent, CARD_COPY } from '~/content/athlete-cards';
import { cn } from '~/lib/cn';

import type { CardControlsApi } from './CardRig';

/**
 * The 3D graded athlete card. Server-rendered as an empty, sized stage; in
 * the browser, once WebGL is confirmed, the three.js scene loads as its own
 * chunk and fades in. There is no flat fallback: without WebGL the section
 * is left out and the page opens on the signing hero. The import sits behind
 * `import.meta.env.SSR`, so the server build never sees three, and pages
 * without a card never download it.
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
  /** Null until checked in the browser; false drops the section. */
  const [canRender3d, setCanRender3d] = useState<boolean | null>(null);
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

  if (canRender3d === false) return null;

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
        // Phones: ~72% of the viewport; md and up: most of the first screen
        // under the signing page's top bar. Either way the next section's
        // edge shows below, and the page still scrolls by swiping past the
        // stage. (One-off sizes for this stage.)
        'bg-field-night relative h-[72svh] max-h-[64rem] min-h-[30rem] w-full overflow-hidden md:h-[calc(86svh-var(--header-h))] md:min-h-[36rem]',
        'focus-visible:outline-ink-night outline-none focus-visible:outline-2 focus-visible:-outline-offset-4',
        className
      )}
    >
      <p id={descriptionId} className="sr-only">
        {CARD_COPY.stageDescription(card)}
      </p>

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
        </div>
      )}

      {/* How to use the card, and a cue that the page goes on below it.
          Decorative: the stage's description says the same to a screen
          reader, and the touches fall through to the canvas. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-4 flex flex-col items-center gap-2"
      >
        <SpecLine
          size="strip"
          className={cn(
            'text-support-night opacity-0 transition-opacity duration-500',
            isSceneReady && 'opacity-100'
          )}
        >
          {CARD_COPY.hint}
        </SpecLine>
        <SpecLine className="text-ink-night flex items-center gap-1.5">
          {CARD_COPY.scrollCue}
          <ArrowDown className="size-3.5 motion-safe:animate-bounce" />
        </SpecLine>
      </div>
    </div>
  );
};
