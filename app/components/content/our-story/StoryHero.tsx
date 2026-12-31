import { Container } from '~/components/common/Container';
import { ContentMedia } from '~/components/common/ContentMedia';
import { Heading } from '~/components/common/Heading';
import { Image } from '~/components/common/Image';
import { usePrefersReducedMotion } from '~/components/common/usePrefersReducedMotion';
import { STORY_GUTTER } from '~/components/content/our-story/styles';
import { OUR_STORY } from '~/content/our-story';
import { cn } from '~/lib/cn';
import { IMAGE_SIZES } from '~/lib/imageSizes';

/**
 * The film, muted on a loop, over its own first frame. The still is what paints
 * first and all that shows under reduced motion: the class hides the film before
 * hydration, then the hook takes it off the page.
 */
export const StoryHero = () => {
  const { hero } = OUR_STORY;
  const isReducedMotion = usePrefersReducedMotion();
  return (
    <section className="bg-story-night relative flex h-140 items-end overflow-hidden text-white lg:h-183">
      <Image
        data={{ url: hero.still.src, width: hero.still.width, height: hero.still.height }}
        alt={hero.still.alt}
        sizes={IMAGE_SIZES.full}
        loading="eager"
        fetchPriority="high"
        className="absolute inset-0 size-full object-cover"
      />
      {!isReducedMotion && (
        <ContentMedia
          media={hero.video}
          sizes={IMAGE_SIZES.full}
          eager
          className="absolute inset-0 size-full object-cover motion-reduce:hidden"
        />
      )}
      {/* The film runs clear: only the strip behind the title is shaded. */}
      <div
        aria-hidden
        className="from-story-night/60 absolute inset-x-0 bottom-0 h-56 bg-linear-to-t to-transparent lg:h-80"
      />
      <Container
        className={cn(STORY_GUTTER, 'relative pb-9 text-shadow-md lg:pb-28 lg:text-center')}
      >
        <p className="tracking-spec text-xs font-medium uppercase">{hero.label}</p>
        <Heading
          as="h1"
          size="none"
          variant="story"
          className="tracking-header mt-3 max-w-75 text-2xl leading-[1.1] md:max-w-none lg:text-3xl"
        >
          {hero.title}
        </Heading>
      </Container>
    </section>
  );
};
