import type { Flashcard } from '../../schemas';

const lesson = 'replication-and-sharding';

export default [
  {
    id: 'l16-mod-n',
    lesson,
    front: 'Going from N to N + 1 servers with `hash mod N`: how many keys move?',
    back: 'About N/(N + 1): half from one to two servers, 90% from 9 to 10. A key stays only if both moduli agree. For a cache, almost every request misses at once.',
    kind: 'number',
  },
  {
    id: 'l16-ring',
    lesson,
    front: 'How does a hash ring place a key?',
    back: 'Hash servers and keys onto the same circle; a key belongs to the first server position clockwise from it. Each server owns the arc between its predecessor and itself.',
    kind: 'concept',
  },
  {
    id: 'l16-ring-moves',
    lesson,
    front: 'What moves when a server joins a ring?',
    back: 'Only keys on the arc it takes over, about 1/N of them. Old servers never swap keys with each other (Karger’s monotonicity).',
    kind: 'concept',
  },
  {
    id: 'l16-vnodes',
    lesson,
    front: 'Three advantages of virtual nodes, per the Dynamo paper?',
    back: 'A leaving server’s load spreads evenly over the rest; a joining server takes roughly equal load from each of the others; and a server’s number of points can follow its capacity.',
    kind: 'concept',
  },
  {
    id: 'l16-one-point',
    lesson,
    front: 'What goes wrong with one point per server?',
    back: 'Arcs vary in size, so load is uneven, and a leaving server hands its whole arc to one neighbour, which can cascade round the ring.',
    kind: 'trade-off',
  },
  {
    id: 'l16-num-tokens',
    lesson,
    front: 'Cassandra’s `num_tokens` default, and why it changed?',
    back: '16 since 4.0, down from 256. Random placement needed many tokens to stay balanced; a deterministic allocator (3.x on) balances with fewer, and every token adds neighbours that widen failure combinations.',
    kind: 'number',
  },
  {
    id: 'l16-jump',
    lesson,
    front: 'Jump consistent hash: strength and limit?',
    back: 'No storage, fast, and very even. Buckets must be numbered sequentially, so you add or remove at the end of the numbering: good for numbered shards, less so for caches that come and go.',
    kind: 'trade-off',
  },
  {
    id: 'l16-rendezvous',
    lesson,
    front: 'Rendezvous (highest random weight) hashing?',
    back: 'An alternative to the ring (Thaler and Ravishankar, 1998): each object name maps to one server in the cluster, the same one every time, with no ring to maintain. How it scores servers is marked ⚠ verify in the lesson.',
    kind: 'concept',
  },
  {
    id: 'l16-maglev',
    lesson,
    front: 'What does Maglev hashing prioritise, and what does it give up?',
    back: 'Even load across backends, from a fixed lookup table. It tolerates a few more disruptions when backends change; Envoy notes it is less stable than ring hash.',
    kind: 'trade-off',
  },
  {
    id: 'l16-bounded',
    lesson,
    front: 'Consistent hashing with bounded loads?',
    back: 'Each server’s capacity is the average load times (1 + ε); a key whose server is full keeps moving clockwise to the first server with room. It caps hot spots that key-balanced hashing cannot.',
    kind: 'concept',
  },
  {
    id: 'l16-vimeo',
    lesson,
    front: 'What did bounded loads do for Vimeo?',
    back: 'Rodland added it to HAProxy as `hash-balance-factor` (HAProxy 1.7). Google’s blog says it helped Vimeo cut cache bandwidth by a factor of almost 8.',
    kind: 'number',
  },
  {
    id: 'l16-membership',
    lesson,
    front: 'Why must all clients agree on the server list?',
    back: 'Clients with different lists send the same key to different servers, so caches serve stale or duplicate entries. Change membership in one versioned step.',
    kind: 'concept',
  },
] satisfies Flashcard[];
