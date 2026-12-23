export type WeekNumber = 1 | 2 | 3;

export interface CurriculumLesson {
  slug: string;
  number: number;
  week: WeekNumber;
  title: string;
}

export interface Week {
  number: WeekNumber;
  title: string;
  lessons: readonly CurriculumLesson[];
}

type WeekDraft = {
  number: WeekNumber;
  title: string;
  lessons: ReadonlyArray<[slug: string, title: string]>;
};

const DRAFT: readonly WeekDraft[] = [
  {
    number: 1,
    title: 'Requests, capacity, APIs',
    lessons: [
      ['request-path', 'The request path: DNS, TLS, HTTP'],
      ['capacity-and-scaling', 'Capacity, availability and scaling'],
      ['apis-and-realtime', 'API styles, gateways and real-time'],
    ],
  },
  {
    number: 2,
    title: 'Data: storage, distribution, consistency',
    lessons: [
      ['storage-and-transactions', 'Storage engines, indexes and transactions'],
      ['replication-and-sharding', 'Replication, sharding and consistent hashing'],
      ['consistency-and-caching', 'Consistency, CAP and caching'],
    ],
  },
  {
    number: 3,
    title: 'Production and design',
    lessons: [
      ['availability-and-resiliency', 'Availability and resiliency patterns'],
      ['services-and-events', 'Service boundaries and event-driven design'],
      ['lld-and-case-studies', 'LLD patterns and case-study capstone'],
    ],
  },
];

let counter = 0;
export const WEEKS: readonly Week[] = DRAFT.map((week) => ({
  number: week.number,
  title: week.title,
  lessons: week.lessons.map(([slug, title]) => {
    counter += 1;
    return { slug, title, number: counter, week: week.number };
  }),
}));

export const LESSONS: readonly CurriculumLesson[] = WEEKS.flatMap((w) => w.lessons);

export function lessonBySlug(slug: string): CurriculumLesson | undefined {
  return LESSONS.find((l) => l.slug === slug);
}

export function lessonPosition(slug: string): {
  week: WeekNumber;
  index: number;
  weekTotal: number;
  overall: number;
  overallTotal: number;
} {
  const lesson = lessonBySlug(slug);
  if (!lesson) throw new Error(`Unknown lesson slug: ${slug}`);
  const week = WEEKS.find((w) => w.number === lesson.week);
  if (!week) throw new Error(`Lesson ${slug} has no week`);
  return {
    week: week.number,
    index: week.lessons.findIndex((l) => l.slug === slug) + 1,
    weekTotal: week.lessons.length,
    overall: lesson.number,
    overallTotal: LESSONS.length,
  };
}
