import { Container } from '~/components/common/Container';
import { ContentMedia } from '~/components/common/ContentMedia';
import { Cta } from '~/components/common/Cta';
import { Heading } from '~/components/common/Heading';
import { SectionHeader } from '~/components/common/SectionHeader';
import { type CoreValue, HOME_CORE_VALUES } from '~/content/home';
import { cn } from '~/lib/cn';
import { IMAGE_SIZES } from '~/lib/imageSizes';

const ValueCard = ({ value, className }: { value: CoreValue; className?: string }) => (
  <div
    className={cn(
      // Padding eases at md, where the card is a ~230px column.
      'flex flex-col items-start justify-center p-8 md:p-6 lg:p-12',
      value.tone === 'dark'
        ? 'bg-tenet-dark text-tenet-dark-text'
        : 'bg-tenet-light text-tenet-light-text',
      className
    )}
  >
    {/* Tenet heading: 18px, 20px tablet, 24px desktop; tracking from the
        Heading brand variant. */}
    <Heading as="h3" size="none" className="text-lg leading-[1.1] md:text-xl xl:text-2xl">
      {value.title}
    </Heading>
    {/* Body: 13px, 14px from md. */}
    <p className="mt-4 max-w-[38ch] text-[0.8125rem] leading-[1.25] md:text-sm">{value.body}</p>
    {value.cta && (
      <Cta to={value.cta.href} prefetch="intent" size="xs" className="mt-6">
        {value.cta.label}
      </Cta>
    )}
  </div>
);

/**
 * "How We Train" — four alternating rows pairing each rule card with its
 * media (wide media ~2/3, narrow card ~1/3, sides alternating per row; single
 * column below md).
 */
export const CoreValues = () => {
  const { heading, subtitle, values } = HOME_CORE_VALUES;

  return (
    <Container className="py-9 md:py-12">
      <SectionHeader
        heading={heading}
        subtitle={subtitle}
        scale="section"
        className="mb-8"
        reveal
      />

      <div className="flex flex-col gap-3">
        {/* Sides alternate starting media-left. */}
        {values.map((value, index) => (
          <div key={value.title} className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <div className="h-64 overflow-hidden bg-field md:col-span-2 md:h-80 lg:h-[420px]">
              <ContentMedia
                media={value.media}
                sizes={IMAGE_SIZES.twoThirds}
                className="size-full object-cover"
              />
            </div>
            <ValueCard value={value} className={index % 2 === 0 ? undefined : 'md:order-first'} />
          </div>
        ))}
      </div>
    </Container>
  );
};
