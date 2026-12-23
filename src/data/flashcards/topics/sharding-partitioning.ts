import type { Flashcard } from '../../schemas';

const lesson = 'replication-and-sharding';

export default [
  {
    id: 'l15-three-words',
    lesson,
    front: 'Partitioning vs sharding vs replication?',
    back: 'Partitioning splits a table into parts (on one server, in PostgreSQL’s case). Sharding puts the parts on different machines. Replication copies the same data to several machines. Replication scales reads, not writes.',
    kind: 'trade-off',
  },
  {
    id: 'l15-pg-partitioning',
    lesson,
    front: 'Two big wins of PostgreSQL declarative partitioning?',
    back: 'Partition pruning, so queries skip partitions that cannot match, and dropping old partitions instead of a bulk `DELETE`, which is far faster and avoids the vacuum work.',
    kind: 'concept',
  },
  {
    id: 'l15-when-partition',
    lesson,
    front: 'PostgreSQL’s rule of thumb for when partitioning pays off?',
    back: 'When the table would otherwise be bigger than the database server’s memory.',
    kind: 'number',
  },
  {
    id: 'l15-good-key',
    lesson,
    front: 'What makes a good shard key?',
    back: 'Many distinct values, used evenly, present in the hot queries, not monotonic if you shard by range, and shared by related tables so their rows stay together.',
    kind: 'concept',
  },
  {
    id: 'l15-range-hash',
    lesson,
    front: 'Range vs hash sharding?',
    back: 'Range keeps close keys together, so range scans hit one shard, but keys that arrive in order pile onto the last shard. Hash spreads load evenly, but a range query goes to every shard.',
    kind: 'trade-off',
  },
  {
    id: 'l15-directory',
    lesson,
    front: 'What does a lookup directory buy and cost?',
    back: 'You can place and move any key or tenant anywhere. It costs a lookup on every request and a service that must never be down or wrong.',
    kind: 'trade-off',
  },
  {
    id: 'l15-vitess-tx',
    lesson,
    front: 'Vitess transaction modes?',
    back: '`single`: one shard only. `multi` (default): spans shards with best-effort commits, so half a transaction can commit. `twopc`: atomic across shards, slower commits, and no isolation in the usual sense.',
    kind: 'concept',
  },
  {
    id: 'l15-scatter',
    lesson,
    front: 'Why avoid scatter-gather on hot paths?',
    back: 'A query without the shard key goes to every shard and waits for the slowest one; its cost grows with the shard count.',
    kind: 'concept',
  },
  {
    id: 'l15-logical-shards',
    lesson,
    front: 'Why create many more logical shards than machines?',
    back: 'Adding capacity becomes moving whole logical shards to new hosts, with no row changing its shard. Notion: 480 logical shards on 32 databases, because 480 divides evenly in many ways.',
    kind: 'concept',
  },
  {
    id: 'l15-dynamo-limit',
    lesson,
    front: 'DynamoDB’s per-partition limit, and why it matters?',
    back: '3,000 read units and 1,000 write units per second. Adaptive capacity helps busy partitions, but no single key can go faster than one partition.',
    kind: 'number',
  },
  {
    id: 'l15-write-sharding',
    lesson,
    front: 'How does write sharding fix a hot key, and what does it cost?',
    back: 'Add a suffix (random, or computed from another attribute) so one logical key becomes many physical keys. Reads of the whole logical key must query every suffix and merge.',
    kind: 'trade-off',
  },
  {
    id: 'l15-mongo-chunks',
    lesson,
    front: 'MongoDB chunks, and what is a jumbo chunk?',
    back: 'Key ranges, 128 MB by default, that MongoDB splits and moves between shards. A jumbo chunk has outgrown the size but cannot be split, usually because it is one shard key value.',
    kind: 'number',
  },
] satisfies Flashcard[];
