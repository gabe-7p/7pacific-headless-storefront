import { useState } from 'react';

import { ContentMedia } from '~/components/common/ContentMedia';
import { STORY_LABEL } from '~/components/content/our-story/styles';
import type { FounderTraining } from '~/content/our-story';
import { cn } from '~/lib/cn';
import { IMAGE_SIZES } from '~/lib/imageSizes';

/**
 * A founder's 9:16 training clip. It shows the still until the visitor presses
 * play, then runs in place with sound and the browser's own controls. Until the
 * content file has a `video`, the play mark is decorative and nothing is pressable.
 */
export const TrainingVideo = ({
  training,
  className,
}: {
  training: FounderTraining;
  className?: string;
}) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const { still, video, label } = training;

  if (video && isPlaying) {
    return (
      <div className={cn('rounded-brand relative aspect-9/16 overflow-hidden bg-black', className)}>
        <video
          src={video.src}
          poster={video.poster ?? still.src}
          aria-label={label}
          autoPlay
          controls
          playsInline
          className="absolute inset-0 size-full object-cover"
        >
          <track kind="captions" srcLang="en" label="English" src={video.captions} />
        </video>
      </div>
    );
  }

  const cover = (
    <>
      <ContentMedia
        media={{ kind: 'image', ...still }}
        sizes={IMAGE_SIZES.storyClip}
        className="absolute inset-0 size-full object-cover"
      />
      <span
        aria-hidden
        className="from-ink/75 absolute inset-x-0 bottom-0 h-1/3 bg-linear-to-t to-transparent"
      />
      <span
        aria-hidden
        className="rounded-brand absolute top-1/2 left-1/2 grid size-9 -translate-1/2 place-items-center bg-white lg:size-12"
      >
        <span className="border-l-ink ml-0.5 border-y-[5px] border-l-8 border-y-transparent" />
      </span>
      <span
        className={cn(
          STORY_LABEL,
          'absolute inset-x-2.5 bottom-3 whitespace-nowrap text-white lg:inset-5 lg:top-auto'
        )}
      >
        {label}
      </span>
    </>
  );
  const box = cn('rounded-brand relative block aspect-9/16 overflow-hidden text-left', className);

  return video ? (
    <button
      type="button"
      aria-label={label}
      onClick={() => setIsPlaying(true)}
      className={cn(
        box,
        'focus-visible:ring-ring cursor-pointer outline-none focus-visible:ring-2'
      )}
    >
      {cover}
    </button>
  ) : (
    <div className={box}>{cover}</div>
  );
};
