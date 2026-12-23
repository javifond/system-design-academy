import type { GlossaryDraft } from './glossary';

/** Week 4 glossary entries. Kept in its own file so parallel weeks don't edit the same lines. */
export const GLOSSARY_WEEK_4: GlossaryDraft[] = [
  // ---- Lesson 5: replication ----
  {
    id: 'replication-lag',
    term: 'Replication lag',
    short: 'How far a follower is behind its leader, in time or in log position.',
    definition:
      'The delay between a write committing on the leader and a follower applying it. Usually milliseconds, but nothing bounds it: load, long transactions or a slow network can stretch it to minutes or hours, and every read from that follower is stale by that much.',
    lesson: 'replication-and-sharding',
    seeAlso: ['read-your-writes'],
  },
  {
    id: 'read-your-writes',
    term: 'Read-your-writes',
    aliases: ['read your writes'],
    short: 'A session guarantee: after you write something, your own later reads include it.',
    definition:
      'One of the four session guarantees of Terry and colleagues: a read that follows a write in the same session must reflect it. Replicated systems provide it by reading the writer’s data from the leader, or from a replica that has caught up past the write’s log position.',
    lesson: 'replication-and-sharding',
    seeAlso: ['replication-lag'],
  },
  {
    id: 'split-brain',
    term: 'Split brain',
    short: 'Two nodes both believe they are the leader and both accept writes.',
    definition:
      'A failure after a network partition or a mistaken failover, when an old leader keeps accepting writes while a new one has been promoted. The copies then diverge. Prevented by fencing: cutting the old leader off, or rejecting writes from an outdated leadership term.',
    lesson: 'replication-and-sharding',
  },
  // ---- Lesson 5: sharding and partitioning ----
  {
    id: 'shard-key',
    term: 'Shard key',
    aliases: ['shard keys', 'distribution column'],
    short: 'The column or columns whose value decides which shard a row lives on.',
    definition:
      'The input to a sharded system’s placement rule (by range, by hash or through a lookup directory). A good one has many distinct values, is used evenly, appears in the hot queries and, for range sharding, does not grow monotonically. Changing it later means moving most of the data.',
    lesson: 'replication-and-sharding',
    seeAlso: ['scatter-gather'],
  },
  {
    id: 'scatter-gather',
    term: 'Scatter-gather',
    short: 'A query sent to every shard, with the answers merged; as slow as the slowest shard.',
    definition:
      'How a sharded system answers a query that does not carry the shard key: send it to all shards in parallel and merge the results. Its latency follows the slowest shard and its cost grows with the shard count, so hot queries should carry the key.',
    lesson: 'replication-and-sharding',
    seeAlso: ['shard-key'],
  },
  // ---- Lesson 5: consistent hashing ----
  {
    id: 'consistent-hashing',
    term: 'Consistent hashing',
    short:
      'Placing keys on servers so that adding or removing a server moves only about 1/N of the keys.',
    definition:
      'A family of placement schemes, starting with Karger et al. (1997), in which a change to the set of servers moves only the keys that must move. The usual construction is a ring: servers and keys are hashed onto a circle, and each key belongs to the first server clockwise. Compare `hash mod N`, which moves about N/(N + 1) of the keys.',
    lesson: 'replication-and-sharding',
    seeAlso: ['virtual-node'],
  },
  {
    id: 'virtual-node',
    term: 'Virtual node',
    aliases: ['vnode', 'vnodes', 'virtual nodes'],
    short: 'One of many points a single server owns on a hash ring, to even out load.',
    definition:
      'Instead of one position on a consistent hashing ring, each physical server gets many (tokens in Dynamo and Cassandra). Load evens out, a leaving server’s keys spread across many others, and bigger machines can take more points. Cassandra’s `num_tokens` default is 16 since 4.0.',
    lesson: 'replication-and-sharding',
    seeAlso: ['consistent-hashing'],
  },
  // ---- Lesson 6: consistency patterns ----
  {
    id: 'causal-consistency',
    term: 'Causal consistency',
    short:
      'Effects are never seen before their causes: a reply never appears before the message it answers.',
    definition:
      'A consistency model weaker than linearizability: operations that are causally related (one read or was told about the other) are seen in the same order everywhere, while unrelated operations may be seen in different orders. MongoDB offers it through causally consistent client sessions.',
    lesson: 'consistency-and-caching',
    seeAlso: ['read-your-writes'],
  },
  {
    id: 'hinted-handoff',
    term: 'Hinted handoff',
    short:
      'A stand-in replica keeps a write for an unreachable one, then hands it over when it returns.',
    definition:
      'Used with sloppy quorums in Dynamo-style stores: when a key’s usual replica is down, another node accepts the write with a hint naming the intended replica, and delivers it once that replica recovers. Writes stay available; until handoff, the intended replica is stale.',
    lesson: 'consistency-and-caching',
  },
  {
    id: 'last-writer-wins',
    term: 'Last writer wins',
    short:
      'Resolve concurrent writes by keeping the one with the latest timestamp and discarding the rest.',
    definition:
      'A conflict resolution rule used by DynamoDB global tables (in their default mode), S3 for concurrent writes to one key, and many replicated stores. Replicas converge, but the losing write disappears without an error, and clock differences decide which one that is.',
    lesson: 'consistency-and-caching',
    seeAlso: ['crdt'],
  },
  {
    id: 'crdt',
    term: 'CRDT',
    expansion: 'Conflict-free replicated data type',
    short:
      'A data type whose replicas always converge once they have received the same updates, with no coordination.',
    definition:
      'Formalised by Shapiro, Preguiça, Baquero and Zawirski (2011): types such as counters, registers and sets, designed so that concurrent updates merge deterministically. Any replica can accept an update at once; replicas that have delivered the same updates are in the same state. Suited to data where every edit must survive, such as collaborative and offline-first apps.',
    lesson: 'consistency-and-caching',
    seeAlso: ['last-writer-wins'],
  },
  {
    id: 's3',
    term: 'S3',
    expansion: 'Amazon Simple Storage Service',
    short:
      'Amazon’s object store: files (objects) under keys in buckets, read and written over HTTP.',
    definition:
      'Amazon’s object storage service. Since December 2020 it gives strong read-after-write consistency for object writes and deletes in all Regions; concurrent writes to one key are settled by the latest timestamp, and bucket configuration changes are eventually consistent.',
    lesson: 'consistency-and-caching',
  },
  // ---- Lesson 6: CAP and PACELC ----
  {
    id: 'network-partition',
    term: 'Network partition',
    aliases: ['partition mode'],
    short:
      'A network failure that splits nodes into groups that cannot reach each other, while each keeps running.',
    definition:
      'Messages between some nodes are lost or delayed indefinitely, often only partly or in one direction. CAP says that while one lasts, a replicated store must refuse some requests or let replicas diverge. Brewer (2012) recommends an explicit partition mode: detect it, limit risky operations, then recover and compensate.',
    lesson: 'consistency-and-caching',
    seeAlso: ['split-brain'],
  },
];
