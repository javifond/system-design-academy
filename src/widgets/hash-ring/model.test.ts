import { describe, expect, test } from 'vitest';
import {
  KEYS,
  MAX_NODES,
  NODE_NAMES,
  buildRing,
  fnv1a32,
  hash32,
  initialRingState,
  loads,
  maxOverMean,
  modAssign,
  movedCount,
  ringAssign,
  ringReducer,
} from './model';

const nodes = (n: number): string[] => NODE_NAMES.slice(0, n);

describe('hashing', () => {
  test('fnv1a32 matches the published FNV-1a test vectors', () => {
    expect(fnv1a32('')).toBe(0x811c9dc5);
    expect(fnv1a32('a')).toBe(0xe40c292c);
    expect(fnv1a32('foobar')).toBe(0xbf9cf968);
  });

  test('hash32 is deterministic, unsigned and 32-bit', () => {
    for (const text of ['', 'key-0', 'node-A#15', 'é']) {
      const h = hash32(text);
      expect(hash32(text)).toBe(h);
      expect(Number.isInteger(h)).toBe(true);
      expect(h).toBeGreaterThanOrEqual(0);
      expect(h).toBeLessThan(2 ** 32);
    }
    expect(hash32('key-1')).not.toBe(hash32('key-2'));
  });
});

describe('buildRing', () => {
  test('places one point per node per virtual node, sorted by position', () => {
    const ring = buildRing(['node-A', 'node-B'], 16);
    expect(ring).toHaveLength(32);
    const positions = ring.map((p) => p.position);
    expect(positions).toEqual(positions.toSorted((a, b) => a - b));
    expect(ring).toContainEqual({ position: hash32('node-B#7'), node: 'node-B' });
  });

  test('an empty node list gives an empty ring', () => {
    expect(buildRing([], 16)).toEqual([]);
  });
});

describe('assignment', () => {
  test('a key goes to the first point at or after its hash, wrapping round to the start', () => {
    const ring = buildRing(nodes(3), 1);
    const assignment = ringAssign(nodes(3), 1, KEYS);
    for (const key of KEYS.slice(0, 50)) {
      const h = hash32(key);
      const owner = (ring.find((point) => point.position >= h) ?? ring[0])?.node;
      expect(assignment.get(key)).toBe(owner);
    }
  });

  test('mod N assigns hash32(key) % N', () => {
    const assignment = modAssign(nodes(3), KEYS);
    for (const key of KEYS.slice(0, 50))
      expect(assignment.get(key)).toBe(nodes(3)[hash32(key) % 3]);
  });

  test('movedCount counts keys whose owner changed', () => {
    const before = new Map([
      ['a', 'node-A'],
      ['b', 'node-B'],
    ]);
    const after = new Map([
      ['a', 'node-A'],
      ['b', 'node-C'],
    ]);
    expect(movedCount(before, after)).toBe(1);
    expect(movedCount(before, before)).toBe(0);
  });

  test('loads counts keys per node, including nodes with none', () => {
    const assignment = new Map([
      ['a', 'node-A'],
      ['b', 'node-A'],
    ]);
    expect(loads(assignment, ['node-A', 'node-B'])).toEqual({ 'node-A': 2, 'node-B': 0 });
  });
});

describe('adding a node', () => {
  for (let n = 1; n < MAX_NODES; n += 1) {
    test(`${String(n)} → ${String(n + 1)} nodes: the ring with 16 virtual nodes moves about 1/(N+1) of the keys`, () => {
      const moved = movedCount(ringAssign(nodes(n), 16, KEYS), ringAssign(nodes(n + 1), 16, KEYS));
      const expected = KEYS.length / (n + 1);
      expect(moved).toBeGreaterThanOrEqual(0.5 * expected);
      expect(moved).toBeLessThanOrEqual(2 * expected);
    });
  }

  for (let n = 2; n < MAX_NODES; n += 1) {
    test(`${String(n)} → ${String(n + 1)} nodes: mod N moves more than half the keys`, () => {
      const moved = movedCount(modAssign(nodes(n), KEYS), modAssign(nodes(n + 1), KEYS));
      expect(moved).toBeGreaterThan(KEYS.length / 2);
    });
  }

  test('with the ring, only the new node gains keys', () => {
    const before = ringAssign(nodes(4), 16, KEYS);
    const after = ringAssign(nodes(5), 16, KEYS);
    for (const key of KEYS) {
      if (before.get(key) !== after.get(key)) expect(after.get(key)).toBe('node-E');
    }
  });
});

describe('Review Focus 1: extremes', () => {
  test('one node owns every key, on the ring and with mod N', () => {
    for (const vnodes of [1, 16])
      expect(loads(ringAssign(nodes(1), vnodes, KEYS), nodes(1))).toEqual({ 'node-A': 1000 });
    expect(loads(modAssign(nodes(1), KEYS), nodes(1))).toEqual({ 'node-A': 1000 });
  });

  test('ten nodes: assignments are deterministic and loads add up', () => {
    const a = ringAssign(nodes(10), 16, KEYS);
    const b = ringAssign(nodes(10), 16, KEYS);
    expect(movedCount(a, b)).toBe(0);
    const total = Object.values(loads(a, nodes(10))).reduce((sum, n) => sum + n, 0);
    expect(total).toBe(KEYS.length);
  });

  test('removing a node moves exactly the keys it owned, and re-adding it restores the assignment', () => {
    for (const vnodes of [1, 16]) {
      const all = nodes(6);
      const before = ringAssign(all, vnodes, KEYS);
      const without = all.filter((node) => node !== 'node-C');
      const after = ringAssign(without, vnodes, KEYS);
      const owned = KEYS.filter((key) => before.get(key) === 'node-C').length;
      expect(movedCount(before, after)).toBe(owned);
      for (const key of KEYS) {
        if (before.get(key) !== after.get(key)) expect(before.get(key)).toBe('node-C');
      }
      expect(movedCount(before, ringAssign(all, vnodes, KEYS))).toBe(0);
    }
  });

  test('loads and max/mean are finite for every node count and both virtual node settings', () => {
    for (let n = 1; n <= MAX_NODES; n += 1) {
      for (const vnodes of [1, 16]) {
        const load = loads(ringAssign(nodes(n), vnodes, KEYS), nodes(n));
        for (const value of Object.values(load)) expect(Number.isFinite(value)).toBe(true);
        expect(Number.isFinite(maxOverMean(load))).toBe(true);
      }
    }
    expect(maxOverMean({})).toBe(0);
  });

  test('with 5 nodes, 16 virtual nodes spread keys more evenly than 1', () => {
    const one = maxOverMean(loads(ringAssign(nodes(5), 1, KEYS), nodes(5)));
    const sixteen = maxOverMean(loads(ringAssign(nodes(5), 16, KEYS), nodes(5)));
    expect(sixteen).toBeLessThan(one);
  });
});

describe('ringReducer', () => {
  test('starts with four nodes, 16 virtual nodes and no change yet', () => {
    const state = initialRingState();
    expect(state.nodes).toEqual(nodes(4));
    expect(state.vnodes).toBe(16);
    expect(state.last).toBeNull();
  });

  test('add takes the first free letter, keeps the list sorted, and stops at ten', () => {
    let state = ringReducer(initialRingState(), { type: 'remove', node: 'node-B' });
    state = ringReducer(state, { type: 'add' });
    expect(state.nodes).toEqual(nodes(4));
    for (let i = 0; i < 10; i += 1) state = ringReducer(state, { type: 'add' });
    expect(state.nodes).toEqual(nodes(10));
  });

  test('remove never takes the last node, and ignores unknown names', () => {
    let state = initialRingState();
    for (const node of nodes(4)) state = ringReducer(state, { type: 'remove', node });
    expect(state.nodes).toEqual(['node-D']);
    expect(ringReducer(state, { type: 'remove', node: 'node-Z' }).nodes).toEqual(['node-D']);
  });

  test('each change records keys moved on the ring and with mod N, never more than the key count', () => {
    let state = ringReducer(initialRingState(), { type: 'add' });
    expect(state.last?.change).toBe('added node-E');
    expect(state.last?.movedRing).toBe(
      movedCount(ringAssign(nodes(4), 16, KEYS), ringAssign(nodes(5), 16, KEYS)),
    );
    expect(state.last?.movedMod).toBe(
      movedCount(modAssign(nodes(4), KEYS), modAssign(nodes(5), KEYS)),
    );
    state = ringReducer(state, { type: 'vnodes', vnodes: 1 });
    expect(state.last?.change).toBe('virtual nodes 16 → 1');
    expect(state.last?.movedMod).toBe(0);
    for (const value of [state.last?.movedRing ?? 0, state.last?.movedMod ?? 0]) {
      expect(value).toBeLessThanOrEqual(KEYS.length);
    }
  });

  test('toggling virtual nodes after other changes and back restores the assignment', () => {
    let state = ringReducer(initialRingState(), { type: 'remove', node: 'node-A' });
    state = ringReducer(state, { type: 'add' });
    const before = ringAssign(state.nodes, state.vnodes, KEYS);
    state = ringReducer(ringReducer(state, { type: 'vnodes', vnodes: 1 }), {
      type: 'vnodes',
      vnodes: 16,
    });
    expect(movedCount(before, ringAssign(state.nodes, state.vnodes, KEYS))).toBe(0);
  });

  test('a no-op change leaves the state as it was', () => {
    const state = initialRingState();
    expect(ringReducer(state, { type: 'vnodes', vnodes: 16 })).toBe(state);
  });
});
