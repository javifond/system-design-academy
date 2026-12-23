import type { Mock } from './schemas';

/** Week 4 mock interviews. Kept in its own file so parallel weeks don't edit the same lines. */
export const MOCKS_WEEK_4: Mock[] = [
  {
    id: 'key-value-store',
    kind: 'hld',
    title: 'A distributed key-value store',
    prompt:
      'Design a distributed key-value store for an online shop’s shopping carts and login sessions. Clients call `get(key)` and `put(key, value)`; values are small blobs the store does not interpret. Adding an item to a cart must succeed even while some servers or a network link are down: a lost “add to cart” is lost revenue. Reads should be fast, and the store must grow by adding machines without downtime.',
    scale:
      'Hypothetical scale for this exercise: 100 million keys, values up to 10 KB (about 2 KB on average), 200,000 reads and 50,000 writes a second at peak, across three availability zones in one region. Target: 99th-percentile latency under 10 ms for reads and 20 ms for writes, and no acknowledged write lost when one machine dies.',
    bestAfterWeek: 2,
    phases: [
      {
        id: 'requirements',
        name: 'Requirements',
        minutes: 5,
        guidance:
          'Pin down the operations (`get`, `put`, `delete`; no range scans or transactions), value sizes, what “highly available writes” means here, how stale a read may be, and whether sessions and carts need the same guarantees. Say what you leave out.',
      },
      {
        id: 'estimation',
        name: 'Estimation',
        minutes: 5,
        guidance:
          'Total data from key count × average value size, times the replication factor; bytes per second in and out at peak; how many nodes that needs once you assume a per-node storage and request budget. Round hard and say each assumption aloud.',
      },
      {
        id: 'api-data-model',
        name: 'API and data model',
        minutes: 10,
        guidance:
          'The client operations and what each returns, including a version (or context) a client sends back on its next write. What a stored record holds: key, value, version information, a tombstone flag for deletes and an expiry time for sessions.',
      },
      {
        id: 'high-level-design',
        name: 'High-level design',
        minutes: 10,
        guidance:
          'Partition keys over nodes with consistent hashing and virtual nodes; replicate each key to N nodes across zones; choose read and write quorums (R and W). Show how a request finds its nodes: a coordinator node, a routing tier or a client that knows the ring.',
      },
      {
        id: 'deep-dive',
        name: 'Deep dive',
        minutes: 10,
        guidance:
          'Take the riskiest part and go deep: a node or a zone failing mid-write (sloppy quorum, hinted handoff), two clients updating the same cart concurrently (versions, last writer wins vs merging), replicas drifting apart (read repair, anti-entropy with Merkle trees), or adding a node without a data stampede.',
      },
      {
        id: 'wrap-up',
        name: 'Wrap-up',
        minutes: 5,
        guidance:
          'Recap in a minute, name the consistency you chose in PACELC terms and what it costs, and what you would monitor: replica divergence, hinted handoff backlog, per-node load and tail latency.',
      },
    ],
    rubric: [
      {
        id: 'requirements',
        criterion:
          'Clarified the operations, value sizes and how stale a read may be, and separated carts from sessions',
        points: 1,
      },
      {
        id: 'partitioning',
        criterion:
          'Partitioned with consistent hashing and virtual nodes, and explained why `hash mod N` would move most keys on every resize',
        points: 2,
      },
      {
        id: 'quorums',
        criterion:
          'Chose a replication factor N and read/write quorums R and W, named the trade-off (R + W > N for overlap, lower W for write availability and latency), and placed replicas in different zones',
        points: 2,
      },
      {
        id: 'failures',
        criterion:
          'Handled node failure: sloppy quorum and hinted handoff keep writes accepted, and said what that does to read-your-writes',
        points: 2,
      },
      {
        id: 'conflicts',
        criterion:
          'Resolved concurrent writes with versions (vector clocks or similar) and either last writer wins or an application merge for carts, and repaired drift with read repair and anti-entropy',
        points: 2,
      },
      {
        id: 'pacelc',
        criterion:
          'Explained the consistency choice in PACELC terms: available during a partition, and lower latency over consistency in normal operation, with what users may see as a result',
        points: 1,
      },
    ],
    followUps: [
      'A customer removes an item from their cart, and it reappears an hour later. Walk me through how that happens and what you change.',
      'One key, a viral product’s stock counter, takes 30% of all writes. What do you do?',
      'Sessions must now be revoked instantly when a user logs out everywhere. Does your consistency choice still work?',
      'You add ten nodes to a forty-node cluster during peak traffic. What moves, how fast, and how do you protect latency while it happens?',
    ],
  },
];
