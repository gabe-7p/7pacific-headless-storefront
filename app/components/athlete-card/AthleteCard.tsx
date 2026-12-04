import { lazy, Suspense, useCallback, useEffect, useId, useRef, useState } from 'react';

import { Image } from '~/components/common/Image';
import { type AthleteCardContent, CARD_COPY } from '~/content/athlete-cards';
import { cn } from '~/lib/cn';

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

  useEffect(() => setCanRender3d(hasWebGL()), []);

  return (
    <div
      ref={stageRef}
      role="group"
      aria-roledescription={CARD_COPY.stageRole}
      aria-label={CARD_COPY.stageLabel(card.displayName)}
      aria-describedby={descriptionId}
      className={cn(
        // ~70% of the viewport, so a phone can still scroll the page past it
        // by swiping outside the stage (one-off sizes for this stage).
        'bg-field-night relative h-[70svh] max-h-[56rem] min-h-[28rem] w-full overflow-hidden',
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
          <Suspense fallback={null}>
            <AthleteCardScene card={card} isActive={isActive} onReady={handleReady} />
          </Suspense>
        </div>
      )}
    </div>
  );
};
