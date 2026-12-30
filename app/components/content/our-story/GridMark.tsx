import { cn } from '~/lib/cn';

/** The small registration cross. Takes its color from `text-*`. */
export const GridMark = ({ className }: { className?: string }) => (
  <span
    aria-hidden
    className={cn(
      'relative block size-2.25 shrink-0 text-white/60 before:absolute before:inset-x-0 before:top-1/2 before:h-px before:-translate-y-1/2 before:bg-current after:absolute after:inset-y-0 after:left-1/2 after:w-px after:-translate-x-1/2 after:bg-current lg:size-2.75',
      className
    )}
  />
);
