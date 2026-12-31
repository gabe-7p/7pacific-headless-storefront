import {
  type FilesImage,
  filesImage,
  type FilesVideo,
  shopifyVideo,
  shopifyVideoThumbnail,
} from '~/lib/shopifyFiles';

/**
 * /pages/our-story copy and media. The copy is verbatim from the Figma page frames
 * (desktop and phone), so a copy change starts there.
 */

const HERO_VIDEO_ID = '8892387c6a704e159c765428c14cc8ab';

export type MissionPhoto = { phrase: string; caption: string; image: FilesImage };

/** One feeling in the closing chapter. From `lg` its photo opens under the line; `focus` places the crop. */
export type Feeling = { text: string; image: FilesImage; focus: string };

/** The founder's training clip. Without `video` the still shows and its play mark is decorative. */
export type FounderTraining = {
  label: string;
  still: FilesImage;
  video?: FilesVideo & { captions?: string };
  /** The post the clip came from: `instagramPostUrl('<shortcode>')`. */
  instagramUrl?: string;
};

export type FounderKey = 'gabe' | 'christine';

export type Founder = {
  key: FounderKey;
  number: string;
  firstName: string;
  name: string;
  role: string;
  /** No portrait renders the plain slate panel. */
  portrait?: FilesImage;
  training?: FounderTraining;
  questions: ReadonlyArray<{ question: string; answer: string }>;
  bio: string;
};

const GABE: Founder = {
  key: 'gabe',
  number: '01',
  firstName: 'Gabe',
  name: 'Gabriel Dalessandro',
  role: 'Co-founder',
  portrait: filesImage('our_founder.jpg', {
    v: 1759817321,
    width: 2724,
    height: 1816,
    alt: 'Gabriel Dalessandro',
  }),
  training: {
    label: 'Watch him train',
    still: filesImage('gabe-training-still.jpg', {
      v: 1798591732,
      width: 1080,
      height: 1920,
      alt: 'Gabe pushing a loaded sled on turf',
    }),
  },
  questions: [
    {
      question: 'What did competing teach you?',
      answer:
        "To love the hard moments as much as the fun ones. Every loss was a major lesson, and without them I wouldn't be where I am today.",
    },
    {
      question: 'What do you obsess over at 7Pacific?',
      answer:
        'Where sweat and heat go. Thinking about how hot you are interferes with your next rep.',
    },
    {
      question: 'What are you chasing now?',
      answer:
        "A 40-inch vertical for volleyball. I'm at 28 now, so it's all explosive work and strength training.",
    },
  ],
  bio: 'Gabe moved from Pennsylvania to California at 18 to play football. He skied competitively, studied at USC and led an engineering team before 7Pacific. He plays volleyball every week.',
};

const CHRISTINE: Founder = {
  key: 'christine',
  number: '02',
  firstName: 'Christine',
  name: 'Christine Simone',
  role: 'Co-founder',
  questions: [
    {
      question: 'What did competing teach you?',
      answer:
        "No one can want it for you. If you don't want it for yourself, it's not going to happen.",
    },
    {
      question: 'What do you obsess over at 7Pacific?',
      answer:
        'The fit in any movement. It has to feel as secure in a squat as it does in a sprint.',
    },
    {
      question: 'What are you chasing now?',
      answer:
        "HYROX San Diego, May 2027. I couldn't run for six years after an injury, so running is my biggest gap and my biggest focus.",
    },
  ],
  bio: 'Christine grew up in Toronto, played competitive soccer and thought she wanted to be a doctor until startups pulled her in. She founded and sold her first company in her 20s, making Forbes 30 Under 30 in Healthcare. Today she mostly strength trains, and she recently swam from Alcatraz.',
};

export const OUR_STORY = {
  seoTitle: 'Our Story',
  chapterCount: '03',

  hero: {
    label: 'Our story',
    titleLines: ['We founded 7Pacific for', 'the Modern-day Athlete'],
    video: {
      kind: 'video' as const,
      src: shopifyVideo(HERO_VIDEO_ID, 'HD-1080p-7.2Mbps-107450520'),
      label: 'Athletes training in 7Pacific',
    },
    /** The film's first frame: what shows until it plays, and under reduced motion. */
    still: {
      src: shopifyVideoThumbnail(HERO_VIDEO_ID, { v: 1798749049 }),
      width: 1920,
      height: 1080,
      alt: '',
    } satisfies FilesImage,
  },

  mission: {
    number: '01',
    label: 'Our mission',
    title: 'Make every athlete feel part of a team',
    body: 'The early mornings. The pre-game nerves. The shared ambition. The teammates who held you accountable. The push to go beyond what you thought you were capable of. The losses that brought you closer. The thrill of winning together.',
    question: 'Do you remember the feeling?',
    galleryLabel: 'A team that',
    previousLabel: 'Previous photo',
    nextLabel: 'Next photo',
    photos: [
      {
        phrase: 'Picks you back up',
        caption: 'Support',
        image: filesImage('hug-at-bakery-run.jpg', {
          v: 1798750031,
          width: 3736,
          height: 4670,
          alt: 'Two athletes hugging at a 7Pacific bakery run',
        }),
      },
      {
        phrase: 'Makes you earn it',
        caption: 'Competition',
        image: filesImage('runners-on-california-street.jpg', {
          v: 1798750031,
          width: 3968,
          height: 4960,
          alt: 'Two athletes running side by side up California Street in San Francisco',
        }),
      },
      {
        phrase: "Won't let you quit",
        caption: 'Accountability',
        image: filesImage('two-athletes-talking-by-the-water.jpg', {
          v: 1798750031,
          width: 3968,
          height: 4960,
          alt: 'Two athletes talking by the water, one holding a phone',
        }),
      },
    ] satisfies ReadonlyArray<MissionPhoto>,
  },

  founders: {
    number: '02',
    label: 'The founders',
    title: 'We do.',
    body: 'We still chase it every day. 7Pacific is for everyone who does too.',
    switchLabel: 'Switch founder',
    panelLabel: 'Meet',
    instagramLabel: 'Watch on Instagram',
    people: { gabe: GABE, christine: CHRISTINE },
  },

  why: {
    number: '03',
    label: 'Why we built this',
    title: 'To celebrate competition, and every door it opened for us.',
    body: [
      "One of those doors led to each other. We never gave up the pursuit of being athletes, and that's how we met: in a volleyball league in 2022. We've been competing ever since. Now we're married and building 7Pacific together.",
      'Years of competing across different sports taught us what athletes need from their gear. We design performance apparel that considers every detail, every movement, and every demand of training. We build for the athlete you never stopped being.',
      'We never had a last game. We keep finding the next one, and we want you on our team.',
    ],
    feelings: [
      {
        text: 'The excitement of chasing something you care about.',
        focus: 'object-[50%_20%]',
        image: filesImage('runner-crossing-california-street.jpg', {
          v: 1798756657,
          width: 1536,
          height: 1920,
          alt: 'An athlete in a dusty rose quarter-zip running across a San Francisco street',
        }),
      },
      {
        text: 'The nerves before you compete, or before you go for that PR.',
        focus: 'object-[50%_22%]',
        image: filesImage('hands-behind-head-at-the-gym.jpg', {
          v: 1798756657,
          width: 1536,
          height: 1920,
          alt: 'An athlete from behind, hands clasped behind their head',
        }),
      },
      {
        text: 'Doing whatever it takes to win.',
        focus: 'object-[50%_76%]',
        image: filesImage('athlete-pushing-a-loaded-sled.jpg', {
          v: 1798756657,
          width: 1536,
          height: 1920,
          alt: 'An athlete pushing a loaded sled across a gym floor',
        }),
      },
    ] satisfies ReadonlyArray<Feeling>,
    photoDesktop: filesImage('chris_in_qz_at_gym.jpg', {
      v: 1794266813,
      width: 3968,
      height: 4960,
      alt: 'An athlete in the quarter-zip at the gym',
    }),
    photoMobile: filesImage('chris-stretching-at-kezar-arch.jpg', {
      v: 1794549547,
      width: 3999,
      height: 4998,
      alt: 'An athlete stretching at the Kezar Stadium arch',
    }),
  },
};
