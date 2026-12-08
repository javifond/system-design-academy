import { describe, expect, test } from 'vitest';
import { LESSONS, WEEKS, lessonBySlug, lessonPosition } from './curriculum';

describe('curriculum', () => {
  test('has 26 lessons', () => {
    expect(LESSONS).toHaveLength(26);
  });

  test('weeks hold 5,4,4,5,4,4 lessons', () => {
    expect(WEEKS.map((w) => w.lessons.length)).toEqual([5, 4, 4, 5, 4, 4]);
  });

  test('lesson numbers run 1..26 in order', () => {
    expect(LESSONS.map((l) => l.number)).toEqual(Array.from({ length: 26 }, (_, i) => i + 1));
  });

  test('slugs are unique', () => {
    expect(new Set(LESSONS.map((l) => l.slug)).size).toBe(26);
  });

  test('lessonBySlug finds a lesson and returns undefined for unknown', () => {
    expect(lessonBySlug('consistent-hashing')?.number).toBe(16);
    expect(lessonBySlug('nope')).toBeUndefined();
  });

  test('lessonPosition reports week, index and overall position', () => {
    expect(lessonPosition('dns')).toEqual({
      week: 1,
      index: 3,
      weekTotal: 5,
      overall: 3,
      overallTotal: 26,
    });
    expect(lessonPosition('rest-design-status-codes')).toEqual({
      week: 2,
      index: 1,
      weekTotal: 4,
      overall: 6,
      overallTotal: 26,
    });
  });
});
