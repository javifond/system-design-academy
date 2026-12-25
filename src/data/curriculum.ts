export type WeekNumber = 1 | 2 | 3;

export const COURSE_SLUGS = [
  'foundations',
  'harness-engineering',
  'application-security',
  'testing-deployment',
  'observability',
  'performance-finops',
  'security-testing',
] as const;

/** URL segment of a course, and its folder in `src/content/lessons/`. */
export type CourseSlug = (typeof COURSE_SLUGS)[number];

export interface CurriculumLesson {
  /** Unique across every course: saved progress is keyed by it alone. */
  slug: string;
  course: CourseSlug;
  /** Position in its course, from 1. */
  number: number;
  week: WeekNumber;
  title: string;
}

export interface Week {
  number: WeekNumber;
  title: string;
  lessons: readonly CurriculumLesson[];
}

export interface Course {
  slug: CourseSlug;
  title: string;
  /** One or two sentences for the academy home page and the course's own. */
  description: string;
  weeks: readonly Week[];
  lessons: readonly CurriculumLesson[];
}

interface CourseDraft {
  slug: CourseSlug;
  title: string;
  description: string;
  weeks: ReadonlyArray<{
    number: WeekNumber;
    title: string;
    lessons: ReadonlyArray<[slug: string, title: string]>;
  }>;
}

const DRAFT: readonly CourseDraft[] = [
  {
    slug: 'foundations',
    title: 'System design foundations',
    description:
      'From a single request to multi-region architecture. Built for HLD and LLD interviews and for the design decisions you make at work.',
    weeks: [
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
    ],
  },
  {
    slug: 'harness-engineering',
    title: 'Harness engineering',
    description:
      'Build the system around a coding agent: its loop, context, tools, memory, permissions and verification, so that its work can be trusted in production.',
    weeks: [
      {
        number: 1,
        title: 'Loop and context',
        lessons: [
          ['prompt-context-harness', 'Prompt, context and harness engineering'],
          ['agent-loop', 'The agent loop: steps, tool calls and recovery'],
          ['context-management', 'Context management: budgets, retrieval and compaction'],
        ],
      },
      {
        number: 2,
        title: 'Reach and limits',
        lessons: [
          ['tools-and-mcp', 'Tools and MCP integrations'],
          ['cross-session-memory', 'Cross-session memory'],
          ['permissions-and-sandboxing', 'Permissions, sandboxes and human gates'],
        ],
      },
      {
        number: 3,
        title: 'Trust and operation',
        lessons: [
          ['verification-harnesses', 'Verification harnesses: tests, critics and retries'],
          ['observability-and-cost', 'Observability and cost control'],
          ['harness-iteration-and-capstone', 'Harness iteration and capstone'],
        ],
      },
    ],
  },
  {
    slug: 'application-security',
    title: 'Application security',
    description:
      'Build security into design and code from the first day: threat models, identity, access, input, secrets, dependencies and AI features, and what to do when something still gets through.',
    weeks: [
      {
        number: 1,
        title: 'Design and identity',
        lessons: [
          ['threat-modelling', 'Shift-left security and threat modelling'],
          ['authentication-and-identity', 'Authentication and modern identity'],
          ['authorisation-and-access-control', 'Authorisation and access control'],
        ],
      },
      {
        number: 2,
        title: 'Boundaries and secrets',
        lessons: [
          ['input-validation-and-injection', 'Input validation and injection defence'],
          ['api-and-service-security', 'API and service security'],
          ['secrets-and-encryption', 'Secrets management and encryption'],
        ],
      },
      {
        number: 3,
        title: 'Supply chain, AI and response',
        lessons: [
          ['supply-chain-security', 'Supply chain and dependency security'],
          ['securing-ai-features', 'Securing AI and LLM-powered features'],
          ['monitoring-and-incident-response', 'Security monitoring and incident response'],
        ],
      },
    ],
  },
  {
    slug: 'testing-deployment',
    title: 'Testing and deployment',
    description:
      'Ship changes often without breaking what works, however much of the code an AI wrote: tests you can trust, a fast pipeline, one artifact, gradual releases, and a way back that you have practised.',
    weeks: [
      {
        number: 1,
        title: 'Confidence before merge',
        lessons: [
          ['testing-pyramid', 'The modern testing pyramid'],
          ['deterministic-tests', 'Deterministic test suites'],
          ['ci-pipelines', 'CI pipeline architecture'],
        ],
      },
      {
        number: 2,
        title: 'From build to users',
        lessons: [
          ['immutable-artifacts', 'Immutable artifacts and build hygiene'],
          ['zero-downtime-releases', 'Zero-downtime releases and schema migrations'],
          ['progressive-delivery', 'Progressive delivery and canary rollouts'],
        ],
      },
      {
        number: 3,
        title: 'Control, failure and feedback',
        lessons: [
          ['feature-flags', 'Feature flags and release decoupling'],
          ['chaos-engineering', 'Chaos engineering and failure injection'],
          ['delivery-metrics', 'DORA metrics and release governance'],
        ],
      },
    ],
  },
  {
    slug: 'observability',
    title: 'Debugging and observability',
    description:
      'See inside a running system and find a fault without guessing: logs, metrics and traces that answer new questions, alerts worth waking up for, a method for debugging in production, and reviews that prevent the next incident.',
    weeks: [
      {
        number: 1,
        title: 'Signals',
        lessons: [
          ['observability-signals', 'Monitoring and observability'],
          ['structured-logging', 'Structured logging'],
          ['metrics-and-slos', 'Metrics, SLIs and SLOs'],
        ],
      },
      {
        number: 2,
        title: 'Across services',
        lessons: [
          ['distributed-tracing', 'Distributed tracing and OpenTelemetry'],
          ['telemetry-pipelines', 'Telemetry pipelines and cost'],
          ['actionable-alerting', 'Actionable alerting without burnout'],
        ],
      },
      {
        number: 3,
        title: 'Diagnosis and learning',
        lessons: [
          ['production-debugging', 'Systematic production debugging'],
          ['observability-driven-development', 'Observability-driven development and AI agents'],
          ['incident-reviews', 'Incident reviews and capstone'],
        ],
      },
    ],
  },
  {
    slug: 'performance-finops',
    title: 'Performance and cloud FinOps',
    description:
      'Make a system faster and cheaper without making it less reliable: what one request costs, where the time and the money really go, which fixes pay back, and how to defend them to engineering and to finance.',
    weeks: [
      {
        number: 1,
        title: 'Measure first',
        lessons: [
          ['unit-economics', 'The performance and FinOps mindset'],
          ['application-profiling', 'Profiling and runtime bottlenecks'],
          ['database-cost', 'Database and query cost'],
        ],
      },
      {
        number: 2,
        title: 'Spend less on the same work',
        lessons: [
          ['network-and-egress', 'Network, payloads and data transfer'],
          ['compute-and-autoscaling', 'Compute sizing, autoscaling and Spot'],
          ['storage-and-retention', 'Storage, retention and telemetry cost'],
        ],
      },
      {
        number: 3,
        title: 'AI, governance and audit',
        lessons: [
          ['ai-and-gpu-cost', 'AI and GPU cost engineering'],
          ['finops-governance', 'FinOps governance and cost-aware design'],
          ['performance-cost-audit', 'Performance and cost audit capstone'],
        ],
      },
    ],
  },
  {
    slug: 'security-testing',
    title: 'Security testing',
    description:
      'Find out whether your defences work, with permission and with proof: scanners, access tests, random input, random users and AI testers in a safe staging system, and findings that stay fixed.',
    weeks: [
      {
        number: 1,
        title: 'Plan and scan',
        lessons: [
          ['security-testing-methods', 'What a security test can prove'],
          ['rules-of-engagement', 'Scope and rules of engagement'],
          ['security-scanning', 'Static and dynamic scanning'],
        ],
      },
      {
        number: 2,
        title: 'Break it in staging',
        lessons: [
          ['access-and-logic-testing', 'Testing access rules and business logic'],
          ['fuzzing', 'Fuzzing and property-based tests'],
          ['monkey-testing', 'Monkey testing under failure'],
        ],
      },
      {
        number: 3,
        title: 'AI and proof',
        lessons: [
          ['ai-security-testers', 'AI security testing agents'],
          ['testing-ai-features', 'Testing your own AI features'],
          ['attack-simulation', 'Attack simulation and the evidence loop'],
        ],
      },
    ],
  },
];

function buildCourse(draft: CourseDraft): Course {
  let number = 0;
  const weeks = draft.weeks.map((week) => ({
    number: week.number,
    title: week.title,
    lessons: week.lessons.map(([slug, title]) => {
      number += 1;
      return { slug, title, number, week: week.number, course: draft.slug };
    }),
  }));
  const { slug, title, description } = draft;
  return { slug, title, description, weeks, lessons: weeks.flatMap((w) => w.lessons) };
}

/** Every course, in the order the academy lists them. */
export const COURSES: readonly Course[] = DRAFT.map(buildCourse);

/** Every lesson of every course, in course order. */
export const LESSONS: readonly CurriculumLesson[] = COURSES.flatMap((course) => course.lessons);

export function courseBySlug(slug: string): Course | undefined {
  return COURSES.find((course) => course.slug === slug);
}

/** The course with a known slug; `courseBySlug` is for text that may not be one. */
export function getCourse(slug: CourseSlug): Course {
  const course = courseBySlug(slug);
  if (!course) throw new Error(`Unknown course slug: ${slug}`);
  return course;
}

export function lessonBySlug(slug: string): CurriculumLesson | undefined {
  return LESSONS.find((l) => l.slug === slug);
}

/** Where a lesson sits in its own course. */
export function lessonPosition(slug: string): {
  week: WeekNumber;
  index: number;
  weekTotal: number;
  overall: number;
  overallTotal: number;
} {
  const lesson = lessonBySlug(slug);
  if (!lesson) throw new Error(`Unknown lesson slug: ${slug}`);
  const course = getCourse(lesson.course);
  const week = course.weeks.find((w) => w.number === lesson.week);
  if (!week) throw new Error(`Lesson ${slug} has no week`);
  return {
    week: week.number,
    index: week.lessons.findIndex((l) => l.slug === slug) + 1,
    weekTotal: week.lessons.length,
    overall: lesson.number,
    overallTotal: course.lessons.length,
  };
}
