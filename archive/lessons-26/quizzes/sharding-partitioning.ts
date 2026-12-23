import type { Quiz } from '../../../src/data/schemas';

export default {
  lesson: 'sharding-partitioning',
  q1: {
    prompt:
      'An events table in PostgreSQL has 2 billion rows and grows by 20 million a day. Almost every query asks for one user’s events in the last 7 days, and rows older than 90 days must be deleted. The server runs at 40% CPU, but the nightly delete takes hours and leaves the table bloated. What do you do first?',
    options: [
      {
        id: 'A',
        text: 'Range-partition the table by day or week on the same server, index by user within each partition, and drop the oldest partition each night.',
        correct: true,
        why: 'The pain is retention and table size, not capacity: the server has headroom. Dropping a partition is far faster than a bulk `DELETE` and avoids the vacuum work, and queries for the last 7 days prune to a handful of partitions. No new machines, no routing, no cross-shard queries.',
      },
      {
        id: 'B',
        text: 'Shard by user ID across eight servers.',
        correct: false,
        why: 'It spreads the rows, but each shard still does the same bulk deletes, and you now run eight databases, a routing layer and cross-shard queries for a problem one server can carry. Shard when one primary cannot carry the writes or the data.',
      },
      {
        id: 'C',
        text: 'Hash-partition the table by user ID on the same server.',
        correct: false,
        why: 'Every partition then holds every day, so deleting old rows is still a bulk delete in each partition. Partition by the column you delete and filter by: time.',
      },
      {
        id: 'D',
        text: 'Add two read replicas and send the queries there.',
        correct: false,
        why: 'Replicas copy the table, bloat and deletes included; the primary still does the nightly delete. They help read load, which is not the problem here.',
      },
    ],
  },
  q2: {
    prompt:
      'A business-to-business product shards its data by hashing the tenant ID over 16 database shards. Last month an enterprise customer with 30 times the data of any other tenant joined. Now shard 7 runs at 95% CPU and its 99th-percentile latency is ten times the others’ for every tenant on it; the other shards sit at 30%. A nightly report across all tenants has also started timing out. What is happening, and what do you fix first?',
    modelAnswer: `**What is happening.**

1. **A hot shard from one huge key value.** All of a tenant’s rows hash to one shard, so the new customer’s data and traffic landed on shard 7. Hashing spreads keys evenly, not load: one key cannot be split.
2. **Noisy neighbours.** Every other tenant on shard 7 shares its CPU and disk, so they all slowed down, not only the big customer.
3. **Scatter-gather.** The nightly report has no shard key, so it queries all 16 shards and waits for the slowest: shard 7. The hot shard now sets the report’s run time.

**Fix first, in this order.**

1. **Protect the other tenants:** move the small tenants off shard 7 (easy if tenants map to logical shards you can move), and add per-tenant limits so one customer cannot use the whole shard.
2. **Give the big tenant room:** place it on a dedicated shard through a directory entry that overrides the hash, or shard its data by a finer key (tenant plus project) so it spreads over several shards.
3. **Take the report off the live shards:** run it against replicas, or feed a separate analytics store from the change stream, instead of scattering a heavy query across production primaries.
4. **Next time:** watch per-shard load and the biggest tenants’ sizes, and decide the large-tenant plan before signing the next one.`,
    rubric: [
      {
        id: 'hot-key',
        criterion:
          'Explains that hashing cannot split one tenant, so one key value made a hot shard',
        points: 1,
      },
      {
        id: 'neighbours',
        criterion:
          'Notes that every tenant sharing shard 7 suffers, and isolates them (move small tenants, per-tenant limits)',
        points: 1,
      },
      {
        id: 'big-tenant',
        criterion:
          'Proposes a dedicated shard via a directory override or a finer shard key for the large tenant',
        points: 2,
      },
      {
        id: 'scatter',
        criterion:
          'Identifies the report as scatter-gather bounded by the slowest shard and moves it off the live primaries',
        points: 1,
      },
    ],
  },
  q3: {
    prompt:
      'A chat app’s messages table has billions of rows and must be sharded. The main read is “the latest 50 messages in a channel, then older pages as you scroll”; writes are heavy; a few channels have millions of members and very high traffic. Users also have a “mentions of me” screen across all channels. Choose the shard key and placement rule, routing, how you add capacity later, and how you handle the busiest channels.',
    modelAnswer: `**Shard key: the channel, plus a time bucket.** The hot read is by channel and time, so key messages by channel ID and a time bucket (say, a week). One channel’s recent messages then sit together, and the scroll reads one bucket, then the previous one. The bucket stops a busy channel from growing one key forever.

**Placement: hash** the (channel, bucket) key over many logical shards, say 1,024, mapped to a few physical databases. Hashing avoids hot spots from new channels being created in order; logical shards let you add machines by moving whole shards.

**Routing:** a small library or a proxy computes the logical shard and looks up its physical host in a map that changes only when shards move.

**Adding capacity:** move logical shards to new hosts: copy, keep copying new writes, verify, switch, then remove the old copy.

**Busiest channels:** smaller time buckets for them, a cache of the latest page in front of the shard, and rate limits on posting. If one bucket still exceeds a shard’s write capacity, split it with a suffix and merge on read.

**“Mentions of me”:** a second table keyed by user ID, written alongside each message that mentions someone, so the screen reads one shard instead of scattering over all of them. Accept that it is updated a moment later, or write it in the same request with retries.`,
    rubric: [
      {
        id: 'key',
        criterion: 'Chooses a key derived from the hot read (channel plus time) and explains why',
        points: 2,
      },
      {
        id: 'logical-shards',
        criterion:
          'Uses many logical shards mapped to fewer physical hosts, and a copy-verify-switch move to add capacity',
        points: 1,
      },
      {
        id: 'hot-channels',
        criterion:
          'Handles the busiest channels with smaller buckets, caching, limits or key suffixes',
        points: 1,
      },
      {
        id: 'secondary-access',
        criterion:
          'Serves the mentions screen from a separate table keyed by user instead of scatter-gather',
        points: 1,
      },
    ],
  },
} satisfies Quiz;
