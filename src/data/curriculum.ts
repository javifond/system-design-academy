export type WeekNumber = 1 | 2 | 3 | 4 | 5 | 6;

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
    title: 'Foundations, networking, metrics',
    lessons: [
      ['client-server-request-lifecycle', 'Client-server model and request lifecycle'],
      ['http-https', 'HTTP/HTTPS'],
      ['dns', 'DNS'],
      ['latency-vs-throughput', 'Latency vs throughput'],
      ['availability-sla-math', 'Availability and SLA math'],
    ],
  },
  {
    number: 2,
    title: 'APIs and real-time',
    lessons: [
      ['rest-design-status-codes', 'REST design and status codes'],
      ['graphql-vs-grpc', 'GraphQL vs gRPC'],
      ['api-gateways-bff', 'API gateways and BFF'],
      ['long-polling-websockets-sse', 'Long polling, WebSockets, SSE'],
    ],
  },
  {
    number: 3,
    title: 'Databases and storage engines',
    lessons: [
      ['relational-model-indexes', 'Relational model and indexes'],
      ['acid-isolation-levels', 'ACID and isolation levels'],
      ['document-wide-column-key-value', 'Document, wide-column, key-value stores'],
      ['choosing-a-database', 'Choosing a database (B-tree vs LSM-tree)'],
    ],
  },
  {
    number: 4,
    title: 'Distributed data',
    lessons: [
      ['replication-sync-async', 'Replication, sync vs async'],
      ['sharding-partitioning', 'Sharding and partitioning'],
      ['consistent-hashing', 'Consistent hashing'],
      ['consistency-patterns', 'Consistency patterns'],
      ['cap-pacelc', 'CAP and PACELC'],
    ],
  },
  {
    number: 5,
    title: 'Scaling, caching, resiliency',
    lessons: [
      ['scaling-load-balancers', 'Vertical vs horizontal scaling, L4 vs L7 load balancers'],
      ['caching-strategies-eviction', 'Caching strategies and eviction'],
      ['availability-patterns', 'Availability patterns'],
      ['resiliency-circuit-breakers', 'Resiliency and circuit breakers'],
    ],
  },
  {
    number: 6,
    title: 'Architectures and patterns',
    lessons: [
      ['monolith-vs-microservices', 'Monolith vs microservices'],
      ['event-driven-queues', 'Event-driven architecture and queues (Kafka, RabbitMQ)'],
      ['structural-design-patterns', 'Structural design patterns, with TypeScript LLD exercises'],
      ['case-studies', 'Case studies: ride location updates, payment idempotency, region failover'],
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
