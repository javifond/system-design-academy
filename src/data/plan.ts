import type { PlanWeekInput } from '../lib/plan-model';
import { WEEKS } from './curriculum';
import { PlanTaskSchema, type PlanTask } from './schemas';

const SAY_ALOUD =
  'Say each of this week’s “say it aloud” lines from memory, then check them on the cheat sheet';
const CARDS = 'Review flashcards on at least four days this week';

const DRAFT: PlanTask[] = [
  {
    id: 'w1-estimate',
    week: 1,
    day: 6,
    path: '/lessons/latency-vs-throughput',
    title:
      'Back-of-envelope drill: estimate peak requests per second, bandwidth and a year of storage for a photo-sharing app',
  },
  { id: 'w1-say-aloud', week: 1, day: 6, path: '/cheatsheet', title: SAY_ALOUD },
  { id: 'w1-cards', week: 1, day: 7, path: '/flashcards', title: CARDS },
  {
    id: 'w2-mock-hld',
    week: 2,
    day: 5,
    path: '/mock',
    title: 'Timed mock interview: one HLD prompt, 45 minutes',
  },
  { id: 'w2-say-aloud', week: 2, day: 6, path: '/cheatsheet', title: SAY_ALOUD },
  { id: 'w2-cards', week: 2, day: 7, path: '/flashcards', title: CARDS },
  {
    id: 'w3-mock-lld',
    week: 3,
    day: 5,
    path: '/mock',
    title: 'Timed mock interview: one LLD prompt, 45 minutes',
  },
  { id: 'w3-say-aloud', week: 3, day: 6, path: '/cheatsheet', title: SAY_ALOUD },
  { id: 'w3-cards', week: 3, day: 7, path: '/flashcards', title: CARDS },
  {
    id: 'w4-mock-hld',
    week: 4,
    day: 6,
    path: '/mock',
    title: 'Timed mock interview: one HLD prompt, 45 minutes',
  },
  { id: 'w4-say-aloud', week: 4, day: 7, path: '/cheatsheet', title: SAY_ALOUD },
  { id: 'w4-cards', week: 4, day: 7, path: '/flashcards', title: CARDS },
  {
    id: 'w5-mock-hld',
    week: 5,
    day: 5,
    path: '/mock',
    title: 'Timed mock interview: one HLD prompt, 45 minutes',
  },
  { id: 'w5-say-aloud', week: 5, day: 6, path: '/cheatsheet', title: SAY_ALOUD },
  { id: 'w5-cards', week: 5, day: 7, path: '/flashcards', title: CARDS },
  {
    id: 'w6-mock-hld',
    week: 6,
    day: 5,
    path: '/mock',
    title: 'Final mock interview: HLD, 45 minutes, then copy it for review',
  },
  {
    id: 'w6-mock-lld',
    week: 6,
    day: 6,
    path: '/mock',
    title: 'Final mock interview: LLD, 45 minutes, then copy it for review',
  },
  {
    id: 'w6-cheatsheet',
    week: 6,
    day: 7,
    path: '/cheatsheet',
    title: 'Print the cheat sheet and talk through every trade-off on it',
  },
];

export const PLAN_TASKS: readonly PlanTask[] = PlanTaskSchema.array().parse(DRAFT);

/** Each week's lessons on days 1..n in curriculum order, then its practice tasks. */
export const PLAN_WEEKS: readonly PlanWeekInput[] = WEEKS.map((week) => ({
  number: week.number,
  items: [
    ...week.lessons.map((lesson, i) => ({ id: lesson.slug, kind: 'lesson' as const, day: i + 1 })),
    ...PLAN_TASKS.filter((task) => task.week === week.number).map((task) => ({
      id: task.id,
      kind: 'task' as const,
      day: task.day,
    })),
  ],
}));
