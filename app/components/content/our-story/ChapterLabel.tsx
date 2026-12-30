import { STORY_LABEL } from '~/components/content/our-story/styles';
import { OUR_STORY } from '~/content/our-story';
import { cn } from '~/lib/cn';

/** "01/03  Our mission": where the chapter sits in the page's three. */
export const ChapterLabel = ({
  number,
  title,
  className,
}: {
  number: string;
  title: string;
  className?: string;
}) => (
  <p className={cn(STORY_LABEL, 'flex gap-3.5', className)}>
    <span>
      {number}
      <span className="opacity-40">/{OUR_STORY.chapterCount}</span>
    </span>
    <span>{title}</span>
  </p>
);
