import { describe, expect, test } from 'vitest';
import { LESSONS, WEEKS } from './curriculum';
import { PLAN_TASKS, PLAN_WEEKS } from './plan';

describe('plan data', () => {
  test('task ids are unique and never collide with lesson slugs', () => {
    const ids = PLAN_TASKS.map((task) => task.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(LESSONS.some((l) => l.slug === id)).toBe(false);
  });

  test('every week lists its lessons on days 1, 3 and 5 in order, then its practice tasks', () => {
    expect(PLAN_WEEKS.map((w) => w.number)).toEqual(WEEKS.map((w) => w.number));
    for (const week of PLAN_WEEKS) {
      const lessons = week.items.filter((i) => i.kind === 'lesson');
      const expected = WEEKS.find((w) => w.number === week.number)?.lessons.map((l) => l.slug);
      expect(lessons.map((i) => i.id)).toEqual(expected);
      expect(lessons.map((i) => i.day)).toEqual(lessons.map((_, i) => 2 * i + 1));
      for (const task of week.items.filter((i) => i.kind === 'task')) {
        expect(lessons.map((i) => i.day)).not.toContain(task.day);
        expect(task.day).toBeLessThanOrEqual(7);
      }
    }
  });

  test('every week has at least one practice task', () => {
    for (const week of PLAN_WEEKS) expect(week.items.some((i) => i.kind === 'task')).toBe(true);
  });
});
