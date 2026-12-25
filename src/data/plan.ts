import type { PlanWeekInput } from '../lib/plan-model';
import type { Course } from './curriculum';
import { PlanTaskSchema, type PlanTask } from './schemas';

type TaskDraft = Omit<PlanTask, 'course'>;

const SAY_ALOUD =
  'Say each of this week’s “say it aloud” lines from memory, then check them on the cheat sheet';
const CARDS = 'Review flashcards on at least four days this week';

const HLD = 'Timed mock interview: one HLD prompt, 45 minutes';
const LLD = 'Timed mock interview: one LLD prompt, 45 minutes';

const FOUNDATIONS: TaskDraft[] = [
  {
    id: 'm1-estimate',
    week: 1,
    day: 4,
    link: { lesson: 'capacity-and-scaling' },
    title:
      'Back-of-envelope drill: estimate peak requests per second, bandwidth and a year of storage for a photo-sharing app',
  },
  { id: 'm1-mock-hld', week: 1, day: 6, link: { page: 'mock' }, title: HLD },
  { id: 'm1-mock-lld', week: 1, day: 7, link: { page: 'mock' }, title: LLD },
  { id: 'm1-say-aloud', week: 1, day: 7, link: { page: 'cheatsheet' }, title: SAY_ALOUD },
  { id: 'm1-cards', week: 1, day: 7, link: { page: 'flashcards' }, title: CARDS },
  { id: 'm2-mock-hld', week: 2, day: 6, link: { page: 'mock' }, title: HLD },
  { id: 'm2-mock-lld', week: 2, day: 7, link: { page: 'mock' }, title: LLD },
  { id: 'm2-say-aloud', week: 2, day: 7, link: { page: 'cheatsheet' }, title: SAY_ALOUD },
  { id: 'm2-cards', week: 2, day: 7, link: { page: 'flashcards' }, title: CARDS },
  {
    id: 'm3-mock-hld',
    week: 3,
    day: 6,
    link: { page: 'mock' },
    title: 'Final mock interview: HLD, 45 minutes, then copy it for review',
  },
  { id: 'm3-cards', week: 3, day: 6, link: { page: 'flashcards' }, title: CARDS },
  {
    id: 'm3-mock-lld',
    week: 3,
    day: 7,
    link: { page: 'mock' },
    title: 'Final mock interview: LLD, 45 minutes, then copy it for review',
  },
  {
    id: 'm3-cheatsheet',
    week: 3,
    day: 7,
    link: { page: 'cheatsheet' },
    title: 'Print the cheat sheet and talk through every trade-off on it',
  },
];

const RUN_REVIEW =
  'Take one agent run of your own from this week and say which part of the harness failed, or nearly did';

const HARNESS_ENGINEERING: TaskDraft[] = [
  {
    id: 'h1-run-review',
    week: 1,
    day: 6,
    link: { lesson: 'prompt-context-harness' },
    title: RUN_REVIEW,
  },
  { id: 'h1-say-aloud', week: 1, day: 7, link: { page: 'cheatsheet' }, title: SAY_ALOUD },
  { id: 'h1-cards', week: 1, day: 7, link: { page: 'flashcards' }, title: CARDS },
  { id: 'h2-run-review', week: 2, day: 6, link: { lesson: 'tools-and-mcp' }, title: RUN_REVIEW },
  { id: 'h2-say-aloud', week: 2, day: 7, link: { page: 'cheatsheet' }, title: SAY_ALOUD },
  { id: 'h2-cards', week: 2, day: 7, link: { page: 'flashcards' }, title: CARDS },
  {
    id: 'h3-capstone',
    week: 3,
    day: 6,
    link: { lesson: 'harness-iteration-and-capstone' },
    title: 'Finish the capstone harness and run it on a real task in one of your own repositories',
  },
  { id: 'h3-say-aloud', week: 3, day: 7, link: { page: 'cheatsheet' }, title: SAY_ALOUD },
  { id: 'h3-cards', week: 3, day: 7, link: { page: 'flashcards' }, title: CARDS },
];

const APPLICATION_SECURITY: TaskDraft[] = [
  {
    id: 's1-threat-model',
    week: 1,
    day: 6,
    link: { lesson: 'threat-modelling' },
    title:
      'Threat-model one system of your own: draw its trust boundaries, then list and rank what can go wrong',
  },
  { id: 's1-say-aloud', week: 1, day: 7, link: { page: 'cheatsheet' }, title: SAY_ALOUD },
  { id: 's1-cards', week: 1, day: 7, link: { page: 'flashcards' }, title: CARDS },
  {
    id: 's2-boundary-review',
    week: 2,
    day: 6,
    link: { lesson: 'input-validation-and-injection' },
    title:
      'Review one endpoint of the same system: follow every input to where it is used, and write a failing test for each gap',
  },
  { id: 's2-say-aloud', week: 2, day: 7, link: { page: 'cheatsheet' }, title: SAY_ALOUD },
  { id: 's2-cards', week: 2, day: 7, link: { page: 'flashcards' }, title: CARDS },
  {
    id: 's3-playbook',
    week: 3,
    day: 6,
    link: { lesson: 'monitoring-and-incident-response' },
    title:
      'Write a one-page playbook for a leaked credential in the same system, and practise it with a colleague',
  },
  { id: 's3-say-aloud', week: 3, day: 7, link: { page: 'cheatsheet' }, title: SAY_ALOUD },
  { id: 's3-cards', week: 3, day: 7, link: { page: 'flashcards' }, title: CARDS },
];

const TESTING_DEPLOYMENT: TaskDraft[] = [
  {
    id: 'd1-sort-tests',
    week: 1,
    day: 6,
    link: { lesson: 'deterministic-tests' },
    title:
      'In one repository of your own, sort the tests by size and time, then find one flaky test and remove its cause',
  },
  { id: 'd1-say-aloud', week: 1, day: 7, link: { page: 'cheatsheet' }, title: SAY_ALOUD },
  { id: 'd1-cards', week: 1, day: 7, link: { page: 'flashcards' }, title: CARDS },
  {
    id: 'd2-migration',
    week: 2,
    day: 6,
    link: { lesson: 'zero-downtime-releases' },
    title:
      'Rename one column in a copy of your database by expand and contract, with the old and new code both running, and go back once on purpose',
  },
  { id: 'd2-say-aloud', week: 2, day: 7, link: { page: 'cheatsheet' }, title: SAY_ALOUD },
  { id: 'd2-cards', week: 2, day: 7, link: { page: 'flashcards' }, title: CARDS },
  {
    id: 'd3-experiment',
    week: 3,
    day: 6,
    link: { lesson: 'chaos-engineering' },
    title:
      'Make one dependency slow in a test environment: write down first what you expect and when you stop, then compare',
  },
  { id: 'd3-say-aloud', week: 3, day: 7, link: { page: 'cheatsheet' }, title: SAY_ALOUD },
  { id: 'd3-cards', week: 3, day: 7, link: { page: 'flashcards' }, title: CARDS },
];

const OBSERVABILITY: TaskDraft[] = [
  {
    id: 'o1-events',
    week: 1,
    day: 6,
    link: { lesson: 'structured-logging' },
    title:
      'In one service of your own, turn the log lines of one request into a single structured event, and add one histogram for its duration',
  },
  { id: 'o1-say-aloud', week: 1, day: 7, link: { page: 'cheatsheet' }, title: SAY_ALOUD },
  { id: 'o1-cards', week: 1, day: 7, link: { page: 'flashcards' }, title: CARDS },
  {
    id: 'o2-trace-and-alert',
    week: 2,
    day: 6,
    link: { lesson: 'distributed-tracing' },
    title:
      'Follow one request through a queue in a single trace, then replace one alert about a cause with one about what users notice',
  },
  { id: 'o2-say-aloud', week: 2, day: 7, link: { page: 'cheatsheet' }, title: SAY_ALOUD },
  { id: 'o2-cards', week: 2, day: 7, link: { page: 'flashcards' }, title: CARDS },
  {
    id: 'o3-planted-fault',
    week: 3,
    day: 6,
    link: { lesson: 'production-debugging' },
    title:
      'Ask somebody to plant a fault in a test environment. Find it, write down each hypothesis and check, then write the review',
  },
  { id: 'o3-say-aloud', week: 3, day: 7, link: { page: 'cheatsheet' }, title: SAY_ALOUD },
  { id: 'o3-cards', week: 3, day: 7, link: { page: 'flashcards' }, title: CARDS },
];

const PERFORMANCE_FINOPS: TaskDraft[] = [
  {
    id: 'p1-cost-of-a-request',
    week: 1,
    day: 6,
    link: { lesson: 'unit-economics' },
    title:
      'For one service of your own, work out the cost of 1,000 requests, then profile its slowest endpoint and write down the most that a fix could save',
  },
  { id: 'p1-say-aloud', week: 1, day: 7, link: { page: 'cheatsheet' }, title: SAY_ALOUD },
  { id: 'p1-cards', week: 1, day: 7, link: { page: 'flashcards' }, title: CARDS },
  {
    id: 'p2-transfer-map',
    week: 2,
    day: 6,
    link: { lesson: 'network-and-egress' },
    title:
      'Draw where the data of one service travels and mark each crossing that you pay for, then compare what one workload asks for with what it uses',
  },
  { id: 'p2-say-aloud', week: 2, day: 7, link: { page: 'cheatsheet' }, title: SAY_ALOUD },
  { id: 'p2-cards', week: 2, day: 7, link: { page: 'flashcards' }, title: CARDS },
  {
    id: 'p3-one-page-audit',
    week: 3,
    day: 6,
    link: { lesson: 'performance-cost-audit' },
    title:
      'Write a one-page audit of a system you know: three ranked fixes, what each saves, what it risks, and one saving that you would refuse',
  },
  { id: 'p3-say-aloud', week: 3, day: 7, link: { page: 'cheatsheet' }, title: SAY_ALOUD },
  { id: 'p3-cards', week: 3, day: 7, link: { page: 'flashcards' }, title: CARDS },
];

const SECURITY_TESTING: TaskDraft[] = [
  {
    id: 'a1-test-plan',
    week: 1,
    day: 6,
    link: { lesson: 'rules-of-engagement' },
    title:
      'Write one page of rules for a security test of your own staging system: targets, forbidden actions, limits, who may stop it, and how you clean up',
  },
  { id: 'a1-say-aloud', week: 1, day: 7, link: { page: 'cheatsheet' }, title: SAY_ALOUD },
  { id: 'a1-cards', week: 1, day: 7, link: { page: 'flashcards' }, title: CARDS },
  {
    id: 'a2-one-invariant',
    week: 2,
    day: 6,
    link: { lesson: 'monkey-testing' },
    title:
      'Write down three rules that must always hold in a system of yours, and test one of them with random input or random actions, with a seed',
  },
  { id: 'a2-say-aloud', week: 2, day: 7, link: { page: 'cheatsheet' }, title: SAY_ALOUD },
  { id: 'a2-cards', week: 2, day: 7, link: { page: 'flashcards' }, title: CARDS },
  {
    id: 'a3-follow-one-event',
    week: 3,
    day: 6,
    link: { lesson: 'attack-simulation' },
    title:
      'Take one harmless sign of an attack in your staging system and follow it: was it recorded, did an alert fire, and did a person see it?',
  },
  { id: 'a3-say-aloud', week: 3, day: 7, link: { page: 'cheatsheet' }, title: SAY_ALOUD },
  { id: 'a3-cards', week: 3, day: 7, link: { page: 'flashcards' }, title: CARDS },
];

/** Three lessons a week, on days 1, 3 and 5; the days between are for practice and review. */
const lessonDay = (index: number): number => 2 * index + 1;

/** Every course's practice tasks. Ticks are saved by task id, so ids are unique across courses. */
export const PLAN_TASKS: readonly PlanTask[] = PlanTaskSchema.array().parse([
  ...FOUNDATIONS.map((task) => ({ ...task, course: 'foundations' })),
  ...HARNESS_ENGINEERING.map((task) => ({ ...task, course: 'harness-engineering' })),
  ...APPLICATION_SECURITY.map((task) => ({ ...task, course: 'application-security' })),
  ...TESTING_DEPLOYMENT.map((task) => ({ ...task, course: 'testing-deployment' })),
  ...OBSERVABILITY.map((task) => ({ ...task, course: 'observability' })),
  ...PERFORMANCE_FINOPS.map((task) => ({ ...task, course: 'performance-finops' })),
  ...SECURITY_TESTING.map((task) => ({ ...task, course: 'security-testing' })),
]);

/** Each week's lessons in curriculum order, then its practice tasks. */
export function planWeeks(course: Course): PlanWeekInput[] {
  return course.weeks.map((week) => ({
    number: week.number,
    items: [
      ...week.lessons.map((lesson, i) => ({
        id: lesson.slug,
        kind: 'lesson' as const,
        day: lessonDay(i),
      })),
      ...PLAN_TASKS.filter((task) => task.course === course.slug && task.week === week.number).map(
        (task) => ({ id: task.id, kind: 'task' as const, day: task.day }),
      ),
    ],
  }));
}
