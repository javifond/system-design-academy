import type { CourseSlug, CurriculumLesson } from './curriculum';
import type { Mock } from './schemas';

/**
 * What search results and link previews show for each page. Page headings and navigation keep
 * their own wording: these titles start with the words that people search for. A title may
 * promise only what its page teaches.
 */
export interface Seo {
  title: string;
  description: string;
}

/** Search results cut a description at about this length. */
export const DESCRIPTION_LIMIT = 160;

export const PAGE_SEO = {
  home: {
    title: 'Free system design course and interview prep',
    description:
      'Free nine-lesson courses on system design, AI agents, security, testing, observability and FinOps, with quizzes, flashcards and mock interviews.',
  },
  glossary: {
    title: 'System design glossary: terms and acronyms',
    description:
      'Short definitions of the terms and acronyms of system design, security, observability, testing, AI agents and FinOps, each linked to its lesson.',
  },
  flashcards: {
    title: 'System design flashcards with spaced repetition',
    description:
      'Free flashcards for system design, security, observability and more. Cards you miss come back sooner, and your progress stays in your browser.',
  },
} as const satisfies Record<string, Seo>;

interface CourseSeo {
  /** Title and description of the course's own page. */
  title: string;
  description: string;
  /** What the course is about, as it reads in the middle of a title. */
  topic: string;
}

export const COURSE_SEO: Readonly<Record<CourseSlug, CourseSeo>> = {
  foundations: {
    title: 'System design course: HLD and LLD interview preparation',
    description:
      'Free system design course in nine lessons: DNS to multi-region, databases, caching, sharding, queues and low-level design, with mock interviews.',
    topic: 'system design',
  },
  'harness-engineering': {
    title: 'Harness engineering course: build reliable AI agents',
    description:
      'Free course on the system around a coding agent: its loop, context, tools and MCP, memory, sandboxing, verification and cost, in nine lessons.',
    topic: 'AI agent engineering',
  },
  'application-security': {
    title: 'Application security course for developers',
    description:
      'Free application security course in nine lessons: threat modelling, authentication, access control, injection, secrets, supply chain and AI features.',
    topic: 'application security',
  },
  'testing-deployment': {
    title: 'Testing and deployment course: CI/CD to canary releases',
    description:
      'Free course in nine lessons: the testing pyramid, flaky tests, CI pipelines, zero-downtime releases, canaries, feature flags and DORA metrics.',
    topic: 'CI/CD and testing',
  },
  observability: {
    title: 'Observability course: logs, metrics, traces and debugging',
    description:
      'Free observability course in nine lessons: structured logging, SLOs, OpenTelemetry tracing, sampling, alerting, debugging and incident reviews.',
    topic: 'observability',
  },
  'performance-finops': {
    title: 'FinOps course: cut cloud costs and improve performance',
    description:
      'Free course in nine lessons: unit economics, profiling, database, network, compute and storage cost, AI and GPU cost, and FinOps governance.',
    topic: 'FinOps and performance',
  },
  'security-testing': {
    title: 'Security testing course: scanning, fuzzing and AI testers',
    description:
      'Free security testing course in nine lessons: rules of engagement, SAST and DAST, access tests, fuzzing, AI testers and attack simulation.',
    topic: 'security testing',
  },
};

export type CourseSeoPage = 'home' | 'plan' | 'cheatsheet' | 'questions' | 'mock';

const capitalise = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

/** Search text of a course's page, and of the pages beside it. */
export function courseSeo(slug: CourseSlug, page: CourseSeoPage = 'home'): Seo {
  const { title, description, topic } = COURSE_SEO[slug];
  switch (page) {
    case 'home':
      return { title, description };
    case 'plan':
      return {
        title: `Three-week ${topic} study plan`,
        description: `A free three-week ${topic} study plan: a day for every lesson and practice task, as a checklist that keeps your progress.`,
      };
    case 'cheatsheet':
      return {
        title: `${capitalise(topic)} cheat sheet: points and numbers`,
        description: `A printable ${topic} cheat sheet: the points to say aloud and the numbers worth knowing from nine lessons, with sources.`,
      };
    case 'questions':
      return {
        title: `${capitalise(topic)} interview questions and answers`,
        description: `${capitalise(topic)} questions with short answers, grouped by lesson: concepts, trade-offs and numbers to revise before an interview.`,
      };
    case 'mock':
      return {
        title: `${capitalise(topic)} mock interviews, timed at 45 minutes`,
        description: `Free ${topic} mock interviews: one prompt, a 45-minute clock, notes for each phase, and a rubric to score yourself afterwards.`,
      };
  }
}

/** Search titles by lesson slug. A lesson's summary is its description. */
export const LESSON_TITLES: Readonly<Record<string, string>> = {
  // System design foundations
  'request-path': 'What happens when you type a URL? DNS, TLS and HTTP',
  'capacity-and-scaling': 'Capacity estimation, load balancing and scaling explained',
  'apis-and-realtime': 'REST vs GraphQL vs gRPC, plus SSE and WebSockets',
  'storage-and-transactions': 'Database indexes, isolation levels, B-tree vs LSM-tree',
  'replication-and-sharding': 'Database sharding vs replication and consistent hashing',
  'consistency-and-caching': 'CAP theorem, consistency models and caching explained',
  'availability-and-resiliency': 'Circuit breakers, retries and failover: resiliency patterns',
  'services-and-events': 'Microservices vs monolith, Kafka, sagas and the outbox',
  'lld-and-case-studies': 'Low-level design patterns and system design case studies',
  // Harness engineering
  'prompt-context-harness': 'Harness engineering vs prompt and context engineering',
  'agent-loop': 'How AI agents work: the agent loop, step by step',
  'context-management': 'Context engineering: manage an AI agent’s context window',
  'tools-and-mcp': 'MCP explained: designing tools that AI agents use well',
  'cross-session-memory': 'AI agent memory: what to keep between sessions',
  'permissions-and-sandboxing': 'How to sandbox AI agents: permissions and human approval',
  'verification-harnesses': 'How to verify AI agent output: tests, critics and retries',
  'observability-and-cost': 'AI agent observability: tracing runs and token costs',
  'harness-iteration-and-capstone': 'How to evaluate AI agents and improve the harness',
  // Application security
  'threat-modelling': 'Threat modelling with STRIDE: a step-by-step guide',
  'authentication-and-identity': 'Authentication explained: passkeys, JWTs and sessions',
  'authorisation-and-access-control': 'RBAC vs ABAC vs ReBAC, and how to prevent IDOR',
  'input-validation-and-injection': 'SQL injection, XSS, CSRF and SSRF: how to prevent them',
  'api-and-service-security': 'API security: keys, mTLS, webhooks and rate limits',
  'secrets-and-encryption': 'Secrets management, envelope encryption and key rotation',
  'supply-chain-security': 'Software supply chain security: SBOM, SLSA and lockfiles',
  'securing-ai-features': 'Prompt injection: how to secure LLM-powered features',
  'monitoring-and-incident-response': 'Security incident response: detect, contain and recover',
  // Testing and deployment
  'testing-pyramid': 'Testing pyramid: unit, integration, contract and E2E tests',
  'deterministic-tests': 'Flaky tests: what causes them and how to fix them',
  'ci-pipelines': 'CI pipeline design: fast checks, caching and merge queues',
  'immutable-artifacts': 'Build once, deploy everywhere: immutable Docker images',
  'zero-downtime-releases': 'Zero-downtime deployments and database migrations',
  'progressive-delivery': 'Canary deployments and progressive delivery explained',
  'feature-flags': 'Feature flags: types, kill switches and flag debt',
  'chaos-engineering': 'Chaos engineering: how to run a safe experiment',
  'delivery-metrics': 'DORA metrics explained: all five, and their limits',
  // Debugging and observability
  'observability-signals': 'Observability vs monitoring: logs, metrics and traces',
  'structured-logging': 'Structured logging: wide events, levels and trace IDs',
  'metrics-and-slos': 'Prometheus metrics, percentiles and SLOs explained',
  'distributed-tracing': 'Distributed tracing with OpenTelemetry explained',
  'telemetry-pipelines': 'Head vs tail sampling and the OpenTelemetry Collector',
  'actionable-alerting': 'How to reduce alert fatigue with burn-rate alerts',
  'production-debugging': 'How to debug production issues, step by step',
  'observability-driven-development': 'Observability-driven development with AI coding agents',
  'incident-reviews': 'How to write a blameless postmortem after an incident',
  // Performance and cloud FinOps
  'unit-economics': 'Cloud unit economics: what does one request cost?',
  'application-profiling': 'Application profiling: flame graphs, leaks and GC pauses',
  'database-cost': 'Reduce database costs: slow queries, indexes and N+1',
  'network-and-egress': 'Cloud egress costs: where they arise and how to cut them',
  'compute-and-autoscaling': 'Kubernetes right-sizing, autoscaling and Spot instances',
  'storage-and-retention': 'Cloud storage costs: S3 classes, lifecycle and retention',
  'ai-and-gpu-cost': 'LLM inference cost: caching, routing, batching and GPUs',
  'finops-governance': 'FinOps explained: cost allocation, budgets and guardrails',
  'performance-cost-audit': 'Cloud cost audit: a two-week plan, step by step',
  // Security testing
  'security-testing-methods': 'Penetration test vs vulnerability scan: what each proves',
  'rules-of-engagement': 'Penetration testing rules of engagement and scope',
  'security-scanning': 'SAST vs DAST vs IAST: what each scanner can find',
  'access-and-logic-testing': 'How to test access control and business logic flaws',
  fuzzing: 'Fuzzing and property-based testing explained',
  'monkey-testing': 'Monkey testing: random users, seeds and invariants',
  'ai-security-testers': 'AI penetration testing agents: how to run them safely',
  'testing-ai-features': 'LLM red teaming: how to test your own AI features',
  'attack-simulation': 'Attack simulation: would anybody notice a real attack?',
};

/** A lesson's search title; its own title until one is written. */
export function lessonTitle(lesson: Pick<CurriculumLesson, 'slug' | 'title'>): string {
  return LESSON_TITLES[lesson.slug] ?? lesson.title;
}

/** Each mock interview as the question an interviewer asks: its page's heading and its links. */
export const MOCK_QUESTIONS: Readonly<Record<string, string>> = {
  'live-match-updates': 'Design live sports updates',
  'rate-limiter': 'Design a rate limiter',
  'seat-booking': 'Design a ticket booking system',
  'key-value-store': 'Design a key-value store',
  'url-shortener': 'Design a URL shortener',
  'lru-cache': 'Design an LRU cache',
  'notification-service': 'Design a notification service',
  'event-bus': 'Design a typed event bus',
};

export function mockQuestion(id: string): string {
  const question = MOCK_QUESTIONS[id];
  if (!question) throw new Error(`Mock interview ${id} has no question in src/data/seo.ts`);
  return question;
}

export function mockSeo(mock: Pick<Mock, 'id' | 'kind'>): Seo {
  const question = mockQuestion(mock.id);
  const kind = mock.kind === 'hld' ? 'system design interview' : 'low-level design interview';
  return {
    title: `${question}: ${kind}`,
    description: `${question} in a 45-minute interview: the brief, what to cover in each phase, what a strong answer includes, and follow-up questions.`,
  };
}
