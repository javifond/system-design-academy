import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import {
  POLICIES,
  PRESETS as EVICTION_PRESETS,
  simulate as simulateEviction,
} from '../../widgets/cache-eviction/model';

const L6 = readFileSync(
  new URL('../../content/lessons/foundations/06-consistency-and-caching.mdx', import.meta.url),
  'utf8',
);

describe('Lesson 6: dated and corrected facts', () => {
  test('PACELC classifications are labelled as Abadi’s defaults, from 2012', () => {
    expect(L6).toMatch(/By their defaults in 2012, Abadi placed/);
  });

  test('Brewer’s Spanner answer is quoted as “yes” in effect, never “effectively CA”', () => {
    expect(L6).toMatch(/[“‘]yes[”’] in effect/);
    expect(L6).not.toMatch(/effectively `?CA`?/i);
  });

  test('DynamoDB multi-Region strong consistency is described with the limits the docs state, dated', () => {
    expect(L6).toMatch(/As the documentation stood in December 2026/);
    expect(L6).toMatch(/exactly three Regions \(three replicas, or two plus a witness\)/);
    expect(L6).toMatch(/neither time-to-live deletion, local secondary indexes nor transactions/);
  });

  test('S3 became strongly consistent in December 2020', () => {
    expect(L6).toMatch(/Since December 2020/);
  });

  test('the claim that sloppy quorums can miss each other is marked as an inference', () => {
    expect(L6).toMatch(/Our inference: read and write sets can then miss each other/);
  });

  test('Redis does not evict by default', () => {
    expect(L6).toMatch(/`maxmemory-policy noeviction`/);
  });

  test('FIFO-based research is not presented as plain FIFO beating LRU', () => {
    expect(L6).toMatch(/neither paper claims that plain FIFO beats LRU/);
    expect(L6).not.toMatch(/(?<!claims that plain )FIFO (beats|outperforms) LRU/i);
  });
});

describe('Lesson 6: what the text says about the eviction playground is what it shows', () => {
  const rates = (id: string): Record<string, number> => {
    const preset = EVICTION_PRESETS.find((p) => p.id === id);
    if (!preset) throw new Error(`No preset ${id}`);
    return Object.fromEntries(
      POLICIES.map((p) => [p, simulateEviction(p, preset.capacity, preset.trace).hitRate]),
    );
  };

  test('A scan: LFU wins', () => {
    expect(L6).toMatch(/On \*\*A scan\*\*, LFU keeps the popular keys and wins/);
    const r = rates('scan');
    expect(r['lfu']).toBeGreaterThan(Math.max(r['lru'] ?? 1, r['fifo'] ?? 1));
  });

  test('Popularity shifts: LRU and FIFO beat LFU', () => {
    expect(L6).toMatch(/On \*\*Popularity shifts\*\*.*LRU and FIFO win/);
    const r = rates('shift');
    expect(Math.min(r['lru'] ?? 0, r['fifo'] ?? 0)).toBeGreaterThan(r['lfu'] ?? 1);
  });

  test('Steady favourites: within a few points', () => {
    expect(L6).toMatch(/On \*\*Steady favourites\*\*, the three land within a few points/);
    const values = Object.values(rates('stable'));
    expect(Math.max(...values) - Math.min(...values)).toBeLessThanOrEqual(0.05);
  });
});
