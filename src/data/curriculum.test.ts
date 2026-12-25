import { describe, expect, test } from 'vitest';
import { COURSES, LESSONS, courseBySlug, lessonBySlug, lessonPosition } from './curriculum';

describe.each(COURSES.map((course) => [course.slug, course] as const))('course %s', (_, course) => {
  test('has nine lessons, the hard cap for a course', () => {
    expect(course.lessons).toHaveLength(9);
  });

  test('three weeks hold three lessons each', () => {
    expect(course.weeks.map((w) => w.lessons.length)).toEqual([3, 3, 3]);
    expect(course.weeks.flatMap((w) => w.lessons)).toEqual(course.lessons);
  });

  test('lesson numbers run 1..9 in order', () => {
    expect(course.lessons.map((l) => l.number)).toEqual(Array.from({ length: 9 }, (_, i) => i + 1));
  });

  test('every lesson names its course', () => {
    expect(new Set(course.lessons.map((l) => l.course))).toEqual(new Set([course.slug]));
  });

  test('its slug is safe in a URL', () => {
    for (const slug of [course.slug, ...course.lessons.map((l) => l.slug)])
      expect(slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });
});

describe('academy', () => {
  test('foundations comes first, so it is the course to start with', () => {
    expect(COURSES[0]?.slug).toBe('foundations');
  });

  test('course slugs are unique', () => {
    expect(new Set(COURSES.map((c) => c.slug)).size).toBe(COURSES.length);
  });

  test('lesson slugs are unique across courses, because saved progress is keyed by slug alone', () => {
    expect(LESSONS).toHaveLength(COURSES.length * 9);
    expect(new Set(LESSONS.map((l) => l.slug)).size).toBe(LESSONS.length);
  });

  test('courseBySlug finds a course and returns undefined for unknown', () => {
    expect(courseBySlug('harness-engineering')?.title).toBe('Harness engineering');
    expect(courseBySlug('nope')).toBeUndefined();
  });

  test('lessonBySlug finds a lesson in any course and returns undefined for unknown', () => {
    expect(lessonBySlug('replication-and-sharding')).toMatchObject({
      course: 'foundations',
      number: 5,
    });
    expect(lessonBySlug('agent-loop')).toMatchObject({ course: 'harness-engineering', number: 2 });
    expect(lessonBySlug('securing-ai-features')).toMatchObject({
      course: 'application-security',
      number: 8,
    });
    expect(lessonBySlug('feature-flags')).toMatchObject({
      course: 'testing-deployment',
      number: 7,
    });
    expect(lessonBySlug('telemetry-pipelines')).toMatchObject({
      course: 'observability',
      number: 5,
    });
    expect(lessonBySlug('compute-and-autoscaling')).toMatchObject({
      course: 'performance-finops',
      number: 5,
    });
    expect(lessonBySlug('fuzzing')).toMatchObject({ course: 'security-testing', number: 5 });
    expect(lessonBySlug('nope')).toBeUndefined();
  });

  test('lessonPosition counts within the lesson’s own course', () => {
    expect(lessonPosition('apis-and-realtime')).toEqual({
      week: 1,
      index: 3,
      weekTotal: 3,
      overall: 3,
      overallTotal: 9,
    });
    expect(lessonPosition('tools-and-mcp')).toEqual({
      week: 2,
      index: 1,
      weekTotal: 3,
      overall: 4,
      overallTotal: 9,
    });
  });
});
