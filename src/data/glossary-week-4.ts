import type { GlossaryDraft } from './glossary';

/** Week 4 glossary entries. Kept in its own file so parallel weeks don't edit the same lines. */
export const GLOSSARY_WEEK_4: GlossaryDraft[] = [
  // ---- Lesson 14: replication ----
  {
    id: 'replication-lag',
    term: 'Replication lag',
    short: 'How far a follower is behind its leader, in time or in log position.',
    definition:
      'The delay between a write committing on the leader and a follower applying it. Usually milliseconds, but nothing bounds it: load, long transactions or a slow network can stretch it to minutes or hours, and every read from that follower is stale by that much.',
    lesson: 'replication-sync-async',
    seeAlso: ['read-your-writes'],
  },
  {
    id: 'read-your-writes',
    term: 'Read-your-writes',
    aliases: ['read your writes'],
    short: 'A session guarantee: after you write something, your own later reads include it.',
    definition:
      'One of the four session guarantees of Terry and colleagues: a read that follows a write in the same session must reflect it. Replicated systems provide it by reading the writer’s data from the leader, or from a replica that has caught up past the write’s log position.',
    lesson: 'replication-sync-async',
    seeAlso: ['replication-lag'],
  },
  {
    id: 'split-brain',
    term: 'Split brain',
    short: 'Two nodes both believe they are the leader and both accept writes.',
    definition:
      'A failure after a network partition or a mistaken failover, when an old leader keeps accepting writes while a new one has been promoted. The copies then diverge. Prevented by fencing: cutting the old leader off, or rejecting writes from an outdated leadership term.',
    lesson: 'replication-sync-async',
  },
  // ---- Lesson 15: sharding and partitioning ----
  {
    id: 'shard-key',
    term: 'Shard key',
    aliases: ['shard keys', 'distribution column'],
    short: 'The column or columns whose value decides which shard a row lives on.',
    definition:
      'The input to a sharded system’s placement rule (by range, by hash or through a lookup directory). A good one has many distinct values, is used evenly, appears in the hot queries and, for range sharding, does not grow monotonically. Changing it later means moving most of the data.',
    lesson: 'sharding-partitioning',
    seeAlso: ['scatter-gather'],
  },
  {
    id: 'scatter-gather',
    term: 'Scatter-gather',
    short: 'A query sent to every shard, with the answers merged; as slow as the slowest shard.',
    definition:
      'How a sharded system answers a query that does not carry the shard key: send it to all shards in parallel and merge the results. Its latency follows the slowest shard and its cost grows with the shard count, so hot queries should carry the key.',
    lesson: 'sharding-partitioning',
    seeAlso: ['shard-key'],
  },
];
