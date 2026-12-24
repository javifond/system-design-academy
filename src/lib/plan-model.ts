import type { CourseSlug } from '../data/curriculum';
import { addDays, daysBetween } from './dates';
import { planStart, type AppState } from './state-schema';

export interface PlanItemInput {
  /** Lesson slug for lessons, task id for tasks. */
  id: string;
  kind: 'lesson' | 'task';
  /** Day of the week it is suggested for, 1–7, counted from the week's first day. */
  day: number;
}

export interface PlanWeekInput {
  number: number;
  items: readonly PlanItemInput[];
}

export interface PlanItemView extends PlanItemInput {
  date: string | undefined;
  done: boolean;
  overdue: boolean;
}

export interface PlanWeekView {
  number: number;
  start: string | undefined;
  end: string | undefined;
  current: boolean;
  items: PlanItemView[];
}

export interface PlanView {
  started: boolean;
  /** Days until the start date, when it is in the future. */
  startsIn: number | undefined;
  /** From 1, while today falls inside the plan. */
  currentWeek: number | undefined;
  weeks: PlanWeekView[];
  done: number;
  total: number;
  overdue: number;
}

/** Dates every lesson and task from the course's start date; lessons are done when submitted, tasks when ticked. */
export function buildPlan(
  course: CourseSlug,
  weeks: readonly PlanWeekInput[],
  state: AppState,
  today: string,
): PlanView {
  const start = planStart(state, course);
  const ticked = new Set(state.plan.manualChecked);
  const elapsed = start === undefined ? undefined : daysBetween(start, today);
  const weekIndex = elapsed === undefined || elapsed < 0 ? undefined : Math.floor(elapsed / 7) + 1;
  const currentWeek = weekIndex !== undefined && weekIndex <= weeks.length ? weekIndex : undefined;

  const views = weeks.map((week): PlanWeekView => {
    const weekStart = start === undefined ? undefined : addDays(start, 7 * (week.number - 1));
    return {
      number: week.number,
      start: weekStart,
      end: weekStart === undefined ? undefined : addDays(weekStart, 6),
      current: week.number === currentWeek,
      items: week.items.map((item) => {
        const date = weekStart === undefined ? undefined : addDays(weekStart, item.day - 1);
        const done =
          item.kind === 'lesson'
            ? state.lessons[item.id]?.submitted !== undefined
            : ticked.has(item.id);
        return { ...item, date, done, overdue: !done && date !== undefined && date < today };
      }),
    };
  });

  const items = views.flatMap((week) => week.items);
  return {
    started: start !== undefined,
    startsIn: elapsed !== undefined && elapsed < 0 ? -elapsed : undefined,
    currentWeek,
    weeks: views,
    done: items.filter((item) => item.done).length,
    total: items.length,
    overdue: items.filter((item) => item.overdue).length,
  };
}
