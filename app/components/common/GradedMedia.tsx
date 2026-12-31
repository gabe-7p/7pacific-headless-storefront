import {
  MediaSlot,
  type MediaSlotRatio,
  type MediaSlotSource,
} from '~/components/common/MediaSlot';
import { cn } from '~/lib/cn';

/**
 * A photo under the unifying grade: the images are shot in different light
 * (fog, beach sun, trail green), so each gets a slight desaturation plus a cool
 * Carbon multiply veil, enough to pull them onto one color profile without
 * visibly costing detail.
 */
export const GradedMedia = ({
  media,
  ratio,
  sizes,
  className,
}: {
  media: MediaSlotSource;
  ratio: MediaSlotRatio;
  sizes: string;
  className?: string;
}) => (
  <div className={cn('relative', className)}>
    <MediaSlot media={media} ratio={ratio} sizes={sizes} className="saturate-[0.85]" />
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 bg-field-night/15 mix-blend-multiply"
    />
  </div>
);
