import { describe, expect, test } from 'vitest';
import { MOCKS } from './mocks';

const mock = (id: string) => MOCKS.find((m) => m.id === id);
const rubricText = (id: string): string =>
  mock(id)
    ?.rubric.map((r) => r.criterion)
    .join('\n') ?? '';

describe('Week 5 mocks', () => {
  test('the shortener is for after Week 3, the cache for after Week 2, and both last 45 minutes', () => {
    expect(mock('url-shortener')?.bestAfterWeek).toBe(3);
    expect(mock('lru-cache')?.bestAfterWeek).toBe(2);
    for (const id of ['url-shortener', 'lru-cache']) {
      expect(mock(id)?.phases.reduce((sum, phase) => sum + phase.minutes, 0)).toBe(45);
    }
  });

  test('the URL shortener is a system design interview with the default phases', () => {
    expect(mock('url-shortener')?.kind).toBe('hld');
    expect(mock('url-shortener')?.title).toBe('A URL shortener at scale');
    expect(mock('url-shortener')?.scale).toMatch(/^Hypothetical scale/);
    expect(mock('url-shortener')?.phases.map((p) => [p.name, p.minutes])).toEqual([
      ['Requirements', 5],
      ['Estimation', 5],
      ['API and data model', 10],
      ['High-level design', 10],
      ['Deep dive', 10],
      ['Wrap-up', 5],
    ]);
  });

  test('its rubric covers ID generation, the redirect status, the read path and availability', () => {
    const rubric = rubricText('url-shortener');
    for (const topic of [/collision/i, /`301`/, /`302`/, /hit rate/i, /CDN/, /region/i]) {
      expect(rubric).toMatch(topic);
    }
    expect(mock('url-shortener')?.rubric.length).toBeGreaterThanOrEqual(4);
    expect(mock('url-shortener')?.followUps.length).toBeGreaterThanOrEqual(3);
  });

  test('the LRU cache is a low-level design interview with the rate limiter’s phases', () => {
    expect(mock('lru-cache')?.kind).toBe('lld');
    expect(mock('lru-cache')?.title).toBe('An LRU cache in TypeScript');
    expect(mock('lru-cache')?.phases.map((p) => p.minutes)).toEqual(
      mock('rate-limiter')?.phases.map((p) => p.minutes),
    );
    expect(mock('lru-cache')?.phases.map((p) => p.minutes)).toEqual([5, 10, 10, 10, 5, 5]);
  });

  test('its rubric covers O(1) operations, eviction, TTL expiry and edge-case tests', () => {
    const rubric = rubricText('lru-cache');
    for (const topic of [
      /O\(1\)/,
      /doubly linked list/i,
      /`Map`/,
      /evict/i,
      /TTL/,
      /capacity 1/i,
      /existing key/i,
    ]) {
      expect(rubric).toMatch(topic);
    }
    expect(mock('lru-cache')?.rubric.length).toBeGreaterThanOrEqual(4);
    expect(mock('lru-cache')?.followUps.length).toBeGreaterThanOrEqual(3);
  });
});
