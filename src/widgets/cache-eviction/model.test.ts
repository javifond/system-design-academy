import { describe, expect, test } from 'vitest';
import { LIMITS, POLICIES, PRESETS, simulate, type Policy } from './model';

// Worked by hand in the order requests arrive. Contents are listed next-to-evict first.
const TRACE = ['A', 'B', 'C', 'A', 'B', 'D', 'A', 'E', 'B', 'C'];

const summary = (policy: Policy, capacity: number, trace: readonly string[]) =>
  simulate(policy, capacity, trace).steps.map((s) => [
    s.key,
    s.hit ? 'hit' : 'miss',
    s.evicted ?? '-',
    s.contents.join(''),
  ]);

describe('LRU, worked by hand (capacity 3)', () => {
  test('evicts the key whose last access is oldest', () => {
    expect(summary('lru', 3, TRACE)).toEqual([
      ['A', 'miss', '-', 'A'],
      ['B', 'miss', '-', 'AB'],
      ['C', 'miss', '-', 'ABC'],
      ['A', 'hit', '-', 'BCA'],
      ['B', 'hit', '-', 'CAB'],
      ['D', 'miss', 'C', 'ABD'],
      ['A', 'hit', '-', 'BDA'],
      ['E', 'miss', 'B', 'DAE'],
      ['B', 'miss', 'D', 'AEB'],
      ['C', 'miss', 'A', 'EBC'],
    ]);
    const result = simulate('lru', 3, TRACE);
    expect([result.hits, result.misses, result.hitRate]).toEqual([3, 7, 0.3]);
  });
});

describe('FIFO, worked by hand (capacity 3)', () => {
  test('evicts the key inserted longest ago, and a hit does not reorder', () => {
    expect(summary('fifo', 3, TRACE)).toEqual([
      ['A', 'miss', '-', 'A'],
      ['B', 'miss', '-', 'AB'],
      ['C', 'miss', '-', 'ABC'],
      ['A', 'hit', '-', 'ABC'],
      ['B', 'hit', '-', 'ABC'],
      ['D', 'miss', 'A', 'BCD'],
      ['A', 'miss', 'B', 'CDA'],
      ['E', 'miss', 'C', 'DAE'],
      ['B', 'miss', 'D', 'AEB'],
      ['C', 'miss', 'A', 'EBC'],
    ]);
    const result = simulate('fifo', 3, TRACE);
    expect([result.hits, result.misses, result.hitRate]).toEqual([2, 8, 0.2]);
  });
});

describe('LFU, worked by hand (capacity 3)', () => {
  test('evicts the lowest access count since insertion', () => {
    expect(summary('lfu', 3, TRACE)).toEqual([
      ['A', 'miss', '-', 'A'],
      ['B', 'miss', '-', 'AB'],
      ['C', 'miss', '-', 'ABC'],
      ['A', 'hit', '-', 'BCA'],
      ['B', 'hit', '-', 'CAB'],
      ['D', 'miss', 'C', 'DAB'],
      ['A', 'hit', '-', 'DBA'],
      ['E', 'miss', 'D', 'EBA'],
      ['B', 'hit', '-', 'EAB'],
      ['C', 'miss', 'E', 'CAB'],
    ]);
    const result = simulate('lfu', 3, TRACE);
    expect([result.hits, result.misses, result.hitRate]).toEqual([4, 6, 0.4]);
  });

  test('reports each key’s count since insertion, in the same order as the contents', () => {
    const steps = simulate('lfu', 3, TRACE).steps;
    expect(steps[6]?.counts).toEqual([1, 2, 3]); // D1 B2 A3
    expect(steps[9]?.counts).toEqual([1, 3, 3]); // C1 A3 B3: C's count restarts after eviction
  });

  test('breaks a tie on count by evicting the least recently accessed, not the earliest inserted', () => {
    // A and B both reach 2; B was last read before A, so B goes, although A was inserted first.
    expect(simulate('lfu', 2, ['A', 'B', 'B', 'A', 'C']).steps[4]?.evicted).toBe('B');
    // Count 1 each: A was accessed least recently.
    expect(simulate('lfu', 2, ['A', 'B', 'C']).steps[2]?.evicted).toBe('A');
  });

  test('a key that comes back after eviction starts again from a count of 1', () => {
    const steps = simulate('lfu', 1, ['A', 'A', 'A', 'B', 'A']).steps;
    expect(steps.map((s) => s.evicted)).toEqual([null, null, null, 'A', 'B']);
    expect(steps[4]?.counts).toEqual([1]);
  });
});

describe('invariants', () => {
  const traces = [TRACE, ...PRESETS.map((p) => p.trace)];

  test('contents never exceed capacity, and hits plus misses equal the trace length', () => {
    for (const policy of POLICIES)
      for (const trace of traces)
        for (
          let capacity: number = LIMITS.capacity.min;
          capacity <= LIMITS.capacity.max;
          capacity += 1
        ) {
          const result = simulate(policy, capacity, trace);
          expect(result.hits + result.misses).toBe(trace.length);
          expect(result.steps).toHaveLength(trace.length);
          for (const step of result.steps) {
            expect(step.contents.length).toBeLessThanOrEqual(capacity);
            expect(new Set(step.contents).size).toBe(step.contents.length);
            expect(step.contents).toContain(step.key);
            if (step.hit) expect(step.evicted).toBeNull();
          }
        }
  });

  test('a key is evicted only when a miss finds the cache full', () => {
    for (const policy of POLICIES) {
      const steps = simulate(policy, 3, TRACE).steps;
      steps.forEach((step, i) => {
        const before = i === 0 ? 0 : (steps[i - 1]?.contents.length ?? 0);
        expect(step.evicted !== null).toBe(!step.hit && before === 3);
      });
    }
  });

  test('when everything fits, the only misses are the first request for each key', () => {
    for (const policy of POLICIES)
      for (const trace of traces) {
        const distinct = new Set(trace).size;
        const result = simulate(policy, distinct, trace);
        expect(result.misses).toBe(distinct);
        expect(result.steps.every((s) => s.evicted === null)).toBe(true);
      }
  });

  test('an empty trace has no hits, no misses and a hit rate of 0', () => {
    expect(simulate('lru', 3, [])).toEqual({ hits: 0, misses: 0, hitRate: 0, steps: [] });
  });

  test('rejects a capacity below 1 or not a whole number', () => {
    expect(() => simulate('lru', 0, TRACE)).toThrow(RangeError);
    expect(() => simulate('lru', 1.5, TRACE)).toThrow(RangeError);
  });
});

describe('presets', () => {
  const rates = (id: string) => {
    const preset = PRESETS.find((p) => p.id === id);
    if (!preset) throw new Error(`no preset ${id}`);
    return Object.fromEntries(
      POLICIES.map((policy) => [policy, simulate(policy, preset.capacity, preset.trace).hitRate]),
    ) as Record<Policy, number>;
  };

  test('there are three, each 30 to 60 requests over a handful of keys, at capacity 2 to 8', () => {
    expect(PRESETS.map((p) => p.id)).toEqual(['scan', 'shift', 'stable']);
    for (const preset of PRESETS) {
      expect(preset.trace.length).toBeGreaterThanOrEqual(30);
      expect(preset.trace.length).toBeLessThanOrEqual(60);
      expect(preset.capacity).toBeGreaterThanOrEqual(LIMITS.capacity.min);
      expect(preset.capacity).toBeLessThanOrEqual(LIMITS.capacity.max);
      expect(preset.capacity).toBeLessThan(new Set(preset.trace).size);
    }
  });

  test('scan: a one-off scan flushes the popular keys from LRU and FIFO, and LFU wins', () => {
    const r = rates('scan');
    expect(r.lfu).toBeGreaterThan(r.lru);
    expect(r.lfu).toBeGreaterThan(r.fifo);
    expect(r.lfu - Math.max(r.lru, r.fifo)).toBeGreaterThanOrEqual(0.1);
  });

  test('shift: when popularity moves, LRU follows it and LFU clings to the old favourites', () => {
    const r = rates('shift');
    expect(r.lru).toBeGreaterThan(r.lfu);
    expect(r.lru - r.lfu).toBeGreaterThanOrEqual(0.2);
    expect(r.lru).toBeGreaterThanOrEqual(r.fifo);
  });

  test('stable: with a steady popular set the three land close together', () => {
    const r = rates('stable');
    const all = Object.values(r);
    expect(Math.max(...all) - Math.min(...all)).toBeLessThanOrEqual(0.1);
    expect(Math.min(...all)).toBeGreaterThan(0.5);
  });
});
