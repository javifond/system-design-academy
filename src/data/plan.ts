import type { PlanWeekInput } from '../lib/plan-model';
import { WEEKS } from './curriculum';
import { PlanTaskSchema, type PlanTask } from './schemas';

const SAY_ALOUD =
  'Say each of this week’s “say it aloud” lines from memory, then check them on the cheat sheet';
const CARDS = 'Review flashcards on at least four days this week';

const HLD = 'Timed mock interview: one HLD prompt, 45 minutes';
const LLD = 'Timed mock interview: one LLD prompt, 45 minutes';

const DRAFT: PlanTask[] = [
  {
    id: 'm1-estimate',
    week: 1,
    day: 4,
    path: '/lessons/capacity-and-scaling',
    title:
      'Back-of-envelope drill: estimate peak requests per second, bandwidth and a year of storage for a photo-sharing app',
  },
  { id: 'm1-mock-hld', week: 1, day: 6, path: '/mock', title: HLD },
  { id: 'm1-mock-lld', week: 1, day: 7, path: '/mock', title: LLD },
  { id: 'm1-say-aloud', week: 1, day: 7, path: '/cheatsheet', title: SAY_ALOUD },
  { id: 'm1-cards', week: 1, day: 7, path: '/flashcards', title: CARDS },
  { id: 'm2-mock-hld', week: 2, day: 6, path: '/mock', title: HLD },
  { id: 'm2-mock-lld', week: 2, day: 7, path: '/mock', title: LLD },
  { id: 'm2-say-aloud', week: 2, day: 7, path: '/cheatsheet', title: SAY_ALOUD },
  { id: 'm2-cards', week: 2, day: 7, path: '/flashcards', title: CARDS },
  {
    id: 'm3-mock-hld',
    week: 3,
    day: 6,
    path: '/mock',
    title: 'Final mock interview: HLD, 45 minutes, then copy it for review',
  },
  { id: 'm3-cards', week: 3, day: 6, path: '/flashcards', title: CARDS },
  {
    id: 'm3-mock-lld',
    week: 3,
    day: 7,
    path: '/mock',
    title: 'Final mock interview: LLD, 45 minutes, then copy it for review',
  },
  {
    id: 'm3-cheatsheet',
    week: 3,
    day: 7,
    path: '/cheatsheet',
    title: 'Print the cheat sheet and talk through every trade-off on it',
  },
];

/** Three lessons a week, on days 1, 3 and 5; the days between are for practice and review. */
const lessonDay = (index: number): number => 2 * index + 1;

export const PLAN_TASKS: readonly PlanTask[] = PlanTaskSchema.array().parse(DRAFT);

/** Each week's lessons in curriculum order, then its practice tasks. */
export const PLAN_WEEKS: readonly PlanWeekInput[] = WEEKS.map((week) => ({
  number: week.number,
  items: [
    ...week.lessons.map((lesson, i) => ({
      id: lesson.slug,
      kind: 'lesson' as const,
      day: lessonDay(i),
    })),
    ...PLAN_TASKS.filter((task) => task.week === week.number).map((task) => ({
      id: task.id,
      kind: 'task' as const,
      day: task.day,
    })),
  ],
}));
