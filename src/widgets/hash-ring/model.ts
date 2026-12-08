// Lesson 16 widget model: consistent hashing on a ring, with and without virtual nodes, against mod N.

const encoder = new TextEncoder();

/** FNV-1a, 32-bit, over the text's UTF-8 bytes. */
export function fnv1a32(text: string): number {
  let hash = 0x811c9dc5;
  for (const byte of encoder.encode(text)) {
    hash ^= byte;
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

/**
 * FNV-1a followed by the murmur3 32-bit finaliser. FNV-1a alone barely mixes the last bytes, so
 * labels that differ only at the end ("node-A#0", "node-A#1") land close together on the ring.
 */
export function hash32(text: string): number {
  let h = fnv1a32(text);
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return h >>> 0;
}

export interface RingPoint {
  position: number;
  node: string;
}

/** One point per node per virtual node, at hash32(`${node}#${i}`), sorted clockwise. */
export function buildRing(nodes: readonly string[], vnodes: number): RingPoint[] {
  return nodes
    .flatMap((node) =>
      Array.from({ length: vnodes }, (_, i) => ({
        position: hash32(`${node}#${String(i)}`),
        node,
      })),
    )
    .toSorted((a, b) => a.position - b.position || a.node.localeCompare(b.node));
}

/** The first point at or after `position`, wrapping round to the start. */
function ownerOf(ring: readonly RingPoint[], position: number): string | undefined {
  let lo = 0;
  let hi = ring.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if ((ring[mid]?.position ?? 0) < position) lo = mid + 1;
    else hi = mid;
  }
  return (ring[lo] ?? ring[0])?.node;
}

export function ringAssign(
  nodes: readonly string[],
  vnodes: number,
  keys: readonly string[],
): Map<string, string> {
  const ring = buildRing(nodes, vnodes);
  const assignment = new Map<string, string>();
  for (const key of keys) {
    const owner = ownerOf(ring, hash32(key));
    if (owner !== undefined) assignment.set(key, owner);
  }
  return assignment;
}

export function modAssign(nodes: readonly string[], keys: readonly string[]): Map<string, string> {
  const assignment = new Map<string, string>();
  if (nodes.length === 0) return assignment;
  for (const key of keys) {
    const owner = nodes[hash32(key) % nodes.length];
    if (owner !== undefined) assignment.set(key, owner);
  }
  return assignment;
}

/** Keys whose owner differs between the two assignments. */
export function movedCount(
  before: ReadonlyMap<string, string>,
  after: ReadonlyMap<string, string>,
): number {
  let moved = 0;
  for (const [key, owner] of before) if (after.get(key) !== owner) moved += 1;
  return moved;
}

export function loads(
  assignment: ReadonlyMap<string, string>,
  nodes: readonly string[],
): Record<string, number> {
  const counts: Record<string, number> = Object.fromEntries(nodes.map((node) => [node, 0]));
  for (const owner of assignment.values()) counts[owner] = (counts[owner] ?? 0) + 1;
  return counts;
}

/** The busiest node's load divided by the mean load; 0 when there are no nodes or keys. */
export function maxOverMean(load: Readonly<Record<string, number>>): number {
  const values = Object.values(load);
  const total = values.reduce((sum, n) => sum + n, 0);
  if (values.length === 0 || total === 0) return 0;
  return Math.max(...values) / (total / values.length);
}

// ---- Widget state ----

export const MAX_NODES = 10;
export const NODE_NAMES: readonly string[] = 'ABCDEFGHIJ'
  .split('')
  .map((letter) => `node-${letter}`);
export const KEYS: readonly string[] = Array.from({ length: 1000 }, (_, i) => `key-${String(i)}`);
export type VirtualNodes = 1 | 16;

export interface RingState {
  nodes: readonly string[];
  vnodes: VirtualNodes;
  /** The most recent change and how many keys it moved under each scheme. */
  last: null | { change: string; movedRing: number; movedMod: number };
}

export type RingAction =
  { type: 'add' } | { type: 'remove'; node: string } | { type: 'vnodes'; vnodes: VirtualNodes };

export function initialRingState(): RingState {
  return { nodes: NODE_NAMES.slice(0, 4), vnodes: 16, last: null };
}

const sortByName = (nodes: readonly string[]): string[] =>
  nodes.toSorted((a, b) => NODE_NAMES.indexOf(a) - NODE_NAMES.indexOf(b));

export function ringReducer(state: RingState, action: RingAction): RingState {
  let nodes = state.nodes;
  let vnodes = state.vnodes;
  let change: string;
  if (action.type === 'add') {
    const free = NODE_NAMES.find((name) => !state.nodes.includes(name));
    if (free === undefined) return state;
    nodes = sortByName([...state.nodes, free]);
    change = `added ${free}`;
  } else if (action.type === 'remove') {
    if (state.nodes.length <= 1 || !state.nodes.includes(action.node)) return state;
    nodes = state.nodes.filter((node) => node !== action.node);
    change = `removed ${action.node}`;
  } else {
    if (action.vnodes === state.vnodes) return state;
    vnodes = action.vnodes;
    change = `virtual nodes ${String(state.vnodes)} → ${String(vnodes)}`;
  }
  return {
    nodes,
    vnodes,
    last: {
      change,
      movedRing: movedCount(
        ringAssign(state.nodes, state.vnodes, KEYS),
        ringAssign(nodes, vnodes, KEYS),
      ),
      movedMod: movedCount(modAssign(state.nodes, KEYS), modAssign(nodes, KEYS)),
    },
  };
}
