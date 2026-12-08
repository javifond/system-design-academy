// Lesson 20 widget model: three eviction policies replayed over the same request trace.

export type Policy = 'lru' | 'lfu' | 'fifo';
export const POLICIES: readonly Policy[] = ['lru', 'lfu', 'fifo'];

export const LIMITS = { capacity: { min: 2, max: 8 } } as const;

export interface Step {
  key: string;
  hit: boolean;
  /** The key this request pushed out, if it was a miss on a full cache. */
  evicted: string | null;
  /** What the cache holds after the request, next to evict first. */
  contents: string[];
  /** Each key’s access count since it was inserted, in the same order as `contents`. */
  counts: number[];
}

export interface SimResult {
  hits: number;
  misses: number;
  /** Hits over requests, 0 for an empty trace. */
  hitRate: number;
  steps: Step[];
}

interface Entry {
  key: string;
  insertedAt: number;
  lastAccess: number;
  count: number;
}

/**
 * Eviction order, lowest first. LRU: oldest last access. FIFO: oldest insertion, whatever the hits.
 * LFU (textbook, not Redis’s approximation): fewest accesses since insertion, ties broken by the
 * oldest last access.
 */
const RANK: Record<Policy, (a: Entry, b: Entry) => number> = {
  lru: (a, b) => a.lastAccess - b.lastAccess,
  fifo: (a, b) => a.insertedAt - b.insertedAt,
  lfu: (a, b) => a.count - b.count || a.lastAccess - b.lastAccess,
};

export function simulate(policy: Policy, capacity: number, trace: readonly string[]): SimResult {
  if (!Number.isInteger(capacity) || capacity < 1)
    throw new RangeError(`capacity must be a whole number of at least 1, got ${String(capacity)}`);
  const rank = RANK[policy];
  const cache = new Map<string, Entry>();
  const steps: Step[] = [];
  let hits = 0;

  trace.forEach((key, time) => {
    const entry = cache.get(key);
    let evicted: string | null = null;
    if (entry) {
      hits += 1;
      entry.lastAccess = time;
      entry.count += 1;
    } else {
      if (cache.size >= capacity) {
        const victim = [...cache.values()].toSorted(rank)[0];
        if (victim) {
          cache.delete(victim.key);
          evicted = victim.key;
        }
      }
      cache.set(key, { key, insertedAt: time, lastAccess: time, count: 1 });
    }
    const ordered = [...cache.values()].toSorted(rank);
    steps.push({
      key,
      hit: entry !== undefined,
      evicted,
      contents: ordered.map((e) => e.key),
      counts: ordered.map((e) => e.count),
    });
  });

  return {
    hits,
    misses: trace.length - hits,
    hitRate: trace.length === 0 ? 0 : hits / trace.length,
    steps,
  };
}

export interface Preset {
  id: 'scan' | 'shift' | 'stable';
  label: string;
  capacity: number;
  trace: readonly string[];
}

const repeat = (pattern: string, times: number): string[] =>
  Array.from({ length: times }, () => pattern.split('')).flat();

export const PRESETS: readonly Preset[] = [
  {
    // Three popular keys, interrupted twice by a one-off scan of keys never read again.
    id: 'scan',
    label: 'A scan',
    capacity: 4,
    trace: [
      ...repeat('ABC', 3),
      ...'DEFGHI'.split(''),
      ...repeat('ABC', 3),
      ...'JKLMN'.split(''),
      ...repeat('ABC', 2),
    ],
  },
  {
    // A and B are popular for a while, then C, D and E take over for good.
    id: 'shift',
    label: 'Popularity shifts',
    capacity: 3,
    trace: [...repeat('AB', 5), ...repeat('CDE', 8)],
  },
  {
    // A steady popular set (A to D) with occasional reads of rarer keys (E to G).
    id: 'stable',
    label: 'Steady favourites',
    capacity: 4,
    trace: 'CFBGACCACDCAEBBDDAEBAAADDCABDBAAACCBCADA'.split(''),
  },
];
