import { Container } from '~/components/common/Container';
import { ContentMedia } from '~/components/common/ContentMedia';
import { Heading } from '~/components/common/Heading';
import { ChapterLabel } from '~/components/content/our-story/ChapterLabel';
import { Feelings } from '~/components/content/our-story/Feelings';
import { GridMark } from '~/components/content/our-story/GridMark';
import { STORY_BODY, STORY_GUTTER } from '~/components/content/our-story/styles';
import { OUR_STORY } from '~/content/our-story';
import { cn } from '~/lib/cn';
import { IMAGE_SIZES } from '~/lib/imageSizes';

/** The closing chapter: one photo behind the copy, a different one on phones. */
export const WhyWeBuiltThis = () => {
  const { why } = OUR_STORY;
  return (
    <section className="group/why bg-story-night relative flex min-h-285 flex-col overflow-hidden text-white lg:min-h-215">
      {/* Hung below the copy, its top edge faded out: at the band's full height the
          athlete's face would sit behind the paragraph. */}
      <div className="absolute inset-x-0 top-96 bottom-0 lg:hidden">
        <ContentMedia
          media={{ kind: 'image', ...why.photoMobile }}
          sizes={IMAGE_SIZES.storyClosing}
          className="absolute inset-0 size-full object-cover object-[47%_50%]"
        />
        <div
          aria-hidden
          className="from-story-night absolute inset-x-0 top-0 h-32 bg-linear-to-b to-transparent"
        />
        {/* An open feeling slides the list up over the athlete, so the photo dims behind it. */}
        <div
          aria-hidden
          className="bg-story-night/80 absolute inset-0 opacity-0 transition-opacity duration-500 group-has-aria-expanded/why:opacity-100 motion-reduce:transition-none"
        />
      </div>
      {/* Wider than the band and hung from the left, which puts the athlete right of
          center and leaves the left clear for copy. The athlete sits about 36% down the photo. */}
      <div className="absolute top-1/2 left-0 hidden aspect-4/5 w-[125%] -translate-y-[36%] lg:block">
        <ContentMedia
          media={{ kind: 'image', ...why.photoDesktop }}
          sizes={IMAGE_SIZES.storyClosing}
          className="size-full object-cover"
        />
      </div>

      <div
        aria-hidden
        className="from-story-night/60 absolute inset-x-0 top-0 hidden h-40 bg-linear-to-b to-transparent lg:block"
      />
      <div
        aria-hidden
        className="from-story-night/78 absolute inset-y-0 left-0 hidden w-205 bg-linear-to-r to-transparent lg:block"
      />
      <div
        aria-hidden
        className="from-story-night/96 via-story-night/86 lg:from-story-night/85 lg:via-story-night/43 absolute inset-x-0 bottom-0 h-155 bg-linear-to-t via-55% to-transparent lg:h-80 lg:via-50%"
      />

      <Container
        className={cn(STORY_GUTTER, 'relative flex flex-1 flex-col pt-6.5 pb-28 lg:pt-14 lg:pb-16')}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3.5">
            <GridMark />
            <ChapterLabel number={why.number} title={why.label} />
          </div>
          <GridMark className="absolute left-1/2 hidden -translate-x-1/2 lg:block" />
          <GridMark className="hidden lg:block" />
        </div>

        <Heading
          size="none"
          variant="story"
          className="tracking-header mt-7.5 max-w-83 text-[1.625rem] md:max-w-115 lg:mt-42 lg:text-[2rem] lg:leading-[1.1]"
        >
          {why.title}
        </Heading>
        <div
          className={cn(
            STORY_BODY,
            'mt-4.5 max-w-83 space-y-3 text-white/80 md:max-w-110 lg:mt-6.5 lg:max-w-95 lg:text-white/78 xl:max-w-115'
          )}
        >
          {why.body.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>

        {/* The top padding from `lg` is the room an open feeling slides up into. */}
        <div className="mt-auto pt-16 lg:w-3/5 lg:pt-50">
          <Feelings />
        </div>
      </Container>
    </section>
  );
};
