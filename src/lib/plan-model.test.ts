import { describe, expect, test } from 'vitest';
import { LESSONS } from '../data/curriculum';
import { buildPlan, type PlanWeekInput } from './plan-model';
import { defaultState, type AppState } from './state-schema';

const slugs = LESSONS.map((l) => l.slug);
const [L1, L2, L3, L4, L5, L6] = slugs as [string, string, string, string, string, string];

const WEEKS: PlanWeekInput[] = [
  {
    number: 1,
    items: [
      { id: L1, kind: 'lesson', day: 1 },
      { id: L2, kind: 'lesson', day: 2 },
      { id: L3, kind: 'lesson', day: 3 },
      { id: L4, kind: 'lesson', day: 4 },
      { id: L5, kind: 'lesson', day: 5 },
      { id: 'w1-drill', kind: 'task', day: 6 },
    ],
  },
  { number: 2, items: [{ id: L6, kind: 'lesson', day: 1 }] },
];

function state(opts: { start?: string; submitted?: string[]; checked?: string[] } = {}): AppState {
  const s = defaultState();
  if (opts.start) s.plan.startDate = opts.start;
  s.plan.manualChecked = opts.checked ?? [];
  for (const slug of opts.submitted ?? []) {
    s.lessons[slug] = {
      submitted: {
        at: '2026-12-01T00:00:00.000Z',
        answers: { q1: 'A', q2: '', q3: '' },
        selfScore: { q2: [], q3: [] },
      },
    };
  }
  return s;
}

describe('study plan', () => {
  test('without a start date there are no dates and nothing is overdue', () => {
    const view = buildPlan('foundations', WEEKS, state(), '2026-12-10');
    expect(view.started).toBe(false);
    expect(view.overdue).toBe(0);
    expect(view.weeks[0]?.items.every((item) => item.date === undefined)).toBe(true);
    expect(view.total).toBe(7);
  });

  test('each item is dated from the start date: week n starts 7(n − 1) days in, day d is d − 1 days after that', () => {
    const view = buildPlan('foundations', WEEKS, state({ start: '2026-12-07' }), '2026-12-01');
    const [w1, w2] = view.weeks;
    expect(w1?.start).toBe('2026-12-07');
    expect(w1?.end).toBe('2026-12-13');
    expect(w1?.items.map((i) => i.date)).toEqual([
      '2026-12-07',
      '2026-12-08',
      '2026-12-09',
      '2026-12-10',
      '2026-12-11',
      '2026-12-12',
    ]);
    expect(w2?.items[0]?.date).toBe('2026-12-14');
  });

  test('lessons are done when their quiz is submitted; tasks when ticked; past undone items are overdue', () => {
    const view = buildPlan(
      'foundations',
      WEEKS,
      state({ start: '2026-12-07', submitted: [L1], checked: ['w1-drill'] }),
      '2026-12-10',
    );
    const items = view.weeks[0]?.items ?? [];
    expect(items.map((i) => i.done)).toEqual([true, false, false, false, false, true]);
    expect(items.map((i) => i.overdue)).toEqual([false, true, true, false, false, false]);
    expect(view.overdue).toBe(2);
    expect(view.done).toBe(2);
    expect(view.currentWeek).toBe(1);
    expect(view.weeks[0]?.current).toBe(true);
  });

  test('a start date in the future counts down and marks nothing overdue', () => {
    const view = buildPlan('foundations', WEEKS, state({ start: '2026-12-20' }), '2026-12-10');
    expect(view.startsIn).toBe(10);
    expect(view.currentWeek).toBeUndefined();
    expect(view.overdue).toBe(0);
  });

  test('after the last week there is no current week and every undone item is overdue', () => {
    const view = buildPlan('foundations', WEEKS, state({ start: '2026-01-05' }), '2026-12-10');
    expect(view.currentWeek).toBeUndefined();
    expect(view.overdue).toBe(7);
  });

  test('ticked ids that are no longer in the plan are ignored', () => {
    const view = buildPlan(
      'foundations',
      WEEKS,
      state({ checked: ['removed-task'] }),
      '2026-12-10',
    );
    expect(view.done).toBe(0);
  });

  test('dates come from the start date of the course asked for', () => {
    const s = state({ start: '2026-12-07' });
    s.plan.startDates = { 'harness-engineering': '2026-12-21' };
    const start = (course: 'foundations' | 'harness-engineering') =>
      buildPlan(course, WEEKS, s, '2026-12-22').weeks[0]?.start;
    expect(start('foundations')).toBe('2026-12-07');
    expect(start('harness-engineering')).toBe('2026-12-21');
  });
});
