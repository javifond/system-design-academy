import { describe, expect, test } from 'vitest';
import { COURSES, LESSONS, lessonBySlug } from './curriculum';
import { mocksFor } from './mocks';
import { PLAN_TASKS, planWeeks } from './plan';

test('task ids are unique and never collide with lesson slugs', () => {
  const ids = PLAN_TASKS.map((task) => task.id);
  expect(new Set(ids).size).toBe(ids.length);
  for (const id of ids) expect(LESSONS.some((l) => l.slug === id)).toBe(false);
});

test('a task links only to its own course, and to mock interviews only where there are some', () => {
  for (const task of PLAN_TASKS) {
    if ('lesson' in task.link) expect(lessonBySlug(task.link.lesson)?.course).toBe(task.course);
    else if (task.link.page === 'mock') expect(mocksFor(task.course)).not.toEqual([]);
  }
});

describe.each(COURSES.map((course) => [course.slug, course] as const))('plan: %s', (_, course) => {
  const weeks = planWeeks(course);

  test('every week lists its lessons on days 1, 3 and 5 in order, then its practice tasks', () => {
    expect(weeks.map((w) => w.number)).toEqual(course.weeks.map((w) => w.number));
    for (const week of weeks) {
      const lessons = week.items.filter((i) => i.kind === 'lesson');
      const expected = course.weeks
        .find((w) => w.number === week.number)
        ?.lessons.map((l) => l.slug);
      expect(lessons.map((i) => i.id)).toEqual(expected);
      expect(lessons.map((i) => i.day)).toEqual(lessons.map((_, i) => 2 * i + 1));
      for (const task of week.items.filter((i) => i.kind === 'task')) {
        expect(lessons.map((i) => i.day)).not.toContain(task.day);
        expect(task.day).toBeLessThanOrEqual(7);
      }
    }
  });

  test('every week has at least one practice task', () => {
    for (const week of weeks) expect(week.items.some((i) => i.kind === 'task')).toBe(true);
  });
});
