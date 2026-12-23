import { describe, expect, test } from 'vitest';
import { LESSONS, WEEKS, lessonBySlug, lessonPosition } from './curriculum';

describe('curriculum', () => {
  test('has nine lessons, the hard cap for the condensed course', () => {
    expect(LESSONS).toHaveLength(9);
  });

  test('three weeks hold three lessons each', () => {
    expect(WEEKS.map((w) => w.lessons.length)).toEqual([3, 3, 3]);
  });

  test('lesson numbers run 1..9 in order', () => {
    expect(LESSONS.map((l) => l.number)).toEqual(Array.from({ length: 9 }, (_, i) => i + 1));
  });

  test('slugs are unique', () => {
    expect(new Set(LESSONS.map((l) => l.slug)).size).toBe(9);
  });

  test('lessonBySlug finds a lesson and returns undefined for unknown', () => {
    expect(lessonBySlug('replication-and-sharding')?.number).toBe(5);
    expect(lessonBySlug('nope')).toBeUndefined();
  });

  test('lessonPosition reports week, index and overall position', () => {
    expect(lessonPosition('apis-and-realtime')).toEqual({
      week: 1,
      index: 3,
      weekTotal: 3,
      overall: 3,
      overallTotal: 9,
    });
    expect(lessonPosition('storage-and-transactions')).toEqual({
      week: 2,
      index: 1,
      weekTotal: 3,
      overall: 4,
      overallTotal: 9,
    });
  });
});
