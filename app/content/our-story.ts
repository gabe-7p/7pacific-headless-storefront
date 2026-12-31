import {
  type FilesImage,
  filesImage,
  type FilesVideo,
  shopifyVideo,
  shopifyVideoThumbnail,
} from '~/lib/shopifyFiles';

/**
 * /pages/our-story copy and media, verbatim from the approved Figma frames.
 * Lines in [square brackets] are answers Gabe and Christine still owe; they
 * render as written until the real ones replace them here.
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
  record: ReadonlyArray<{ label: string; value: string }>;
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
    label: 'Watch Gabe train',
    still: filesImage('gabe-training-still.jpg', {
      v: 1798591732,
      width: 1080,
      height: 1920,
      alt: 'Gabe pushing a loaded sled on turf',
    }),
  },
  questions: [
    {
      question: 'How did you two meet?',
      answer:
        "Playing in a volleyball league in 2022. We've been competing with each other ever since.",
    },
    {
      question: 'Why start 7Pacific?',
      answer:
        'Competition opened every door for us. We wanted to make the kit for people who love it as much as we do.',
    },
    {
      question: 'What are you training for?',
      answer: 'HYROX San Diego in May 2027. The strength is there. Running is the gap.',
    },
    { question: 'Who calls who out?', answer: '[A time Christine called you out.]' },
  ],
  bio: 'Gabe moved from Pennsylvania to California at 18 to play football. He skied competitively, studied at USC and led an engineering team before 7Pacific. He plays volleyball every week.',
  record: [
    { label: 'Back squat', value: '355 lb' },
    { label: 'Power clean', value: '220 lb' },
    { label: 'Next race', value: 'HYROX San Diego, May 2027' },
  ],
};

const CHRISTINE: Founder = {
  key: 'christine',
  number: '02',
  firstName: 'Christine',
  name: 'Christine Simone',
  role: 'Co-founder',
  questions: [
    {
      question: 'How did you two meet?',
      answer: '[Her version of the same story, one sentence.]',
    },
    {
      question: 'Why go all in on 7Pacific?',
      answer: '[Why she went all in after selling her company.]',
    },
    { question: 'What are you training for?', answer: '[Her answer.]' },
    { question: 'Who calls who out?', answer: '[A time she called Gabe out.]' },
  ],
  bio: "Christine built and sold her own company and made the Forbes 30 Under 30 list before going all in on 7Pacific. [Add her sport, where she's from and what she runs.]",
  record: [
    { label: 'Forbes', value: '30 Under 30' },
    { label: 'Best number', value: '[Add]' },
    { label: 'Training for', value: '[Add]' },
  ],
};

export const OUR_STORY = {
  seoTitle: 'Our Story',
  chapterCount: '03',

  hero: {
    label: 'Our story',
    title: 'Premium training for athletes who compete.',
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
    title: 'Make every athlete feel like they are part of a team',
    body: 'What a team gives you: people who push you, support you and call you out. Then the feelings: the chase, the nerves before a PR, the win.',
    question: 'Do you remember the feeling?',
    galleryLabel: 'People who',
    previousLabel: 'Previous photo',
    nextLabel: 'Next photo',
    photos: [
      {
        phrase: 'Push you',
        caption: 'Competition',
        image: filesImage('runners-on-california-street.jpg', {
          v: 1798750031,
          width: 3968,
          height: 4960,
          alt: 'Two athletes running side by side up California Street in San Francisco',
        }),
      },
      {
        phrase: 'Support you',
        caption: 'Support',
        image: filesImage('hug-at-bakery-run.jpg', {
          v: 1798750031,
          width: 3736,
          height: 4670,
          alt: 'Two athletes hugging at a 7Pacific bakery run',
        }),
      },
      {
        phrase: 'Call you out',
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
    body: "We met playing in a volleyball league. Now we're married and we run 7Pacific together. Ask us anything.",
    switchLabel: 'Switch founder',
    recordLabel: 'On the record',
    instagramLabel: 'Watch on Instagram',
    people: { gabe: GABE, christine: CHRISTINE },
  },

  why: {
    number: '03',
    label: 'Why we built this',
    title: 'To celebrate competition, and every door it opened for us.',
    body: "We love fitness, and being athletes is a lifelong pursuit for us. We believe competition brings out the best in people and leads to new ideas. Fitness is a crowded space, and that's the point. It pushes us to make things that look and feel different, from the laser-cut perforations in every piece to colors like Dusty Rose.",
    hint: { hover: 'Hover', tap: 'Tap' },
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
    closing: {
      label: 'Play your own game',
      text: 'There are so many ways to play the game. We want you to play your own, and win it your way.',
    },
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
