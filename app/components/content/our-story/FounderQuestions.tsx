import { Heading } from '~/components/common/Heading';
import { STORY_BODY, STORY_LABEL } from '~/components/content/our-story/styles';
import type { Founder } from '~/content/our-story';
import { cn } from '~/lib/cn';

/** "Ask Gabe / 04 questions" and the answers: stacked on phones, a three-column row from `lg`. */
export const FounderQuestions = ({ founder }: { founder: Founder }) => (
  <div>
    <p className={cn(STORY_LABEL, 'text-white/50')}>
      Ask {founder.firstName} / {String(founder.questions.length).padStart(2, '0')} questions
    </p>
    <ol className="mt-4 lg:mt-5">
      {founder.questions.map(({ question, answer }, index) => (
        <li
          key={question}
          className="grid grid-cols-[2.125rem_1fr] border-t border-white/20 py-4 lg:grid-cols-[3.5rem_minmax(0,288fr)_minmax(0,411fr)] lg:border-white/18 lg:py-5.5"
        >
          <span className={cn(STORY_LABEL, 'pt-1 text-white/50')}>
            {String(index + 1).padStart(2, '0')}
          </span>
          <Heading
            as="h4"
            size="none"
            variant="story"
            className="tracking-header text-lg leading-[1.08] lg:pr-6 lg:text-xl lg:leading-[1.2] lg:tracking-normal lg:normal-case"
          >
            {question}
          </Heading>
          <p
            className={cn(
              STORY_BODY,
              'col-start-2 mt-1.5 text-white/74 lg:col-start-3 lg:mt-0 lg:text-white/76'
            )}
          >
            {answer}
          </p>
        </li>
      ))}
    </ol>
  </div>
);
