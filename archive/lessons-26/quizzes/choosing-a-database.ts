import type { Quiz } from '../../../src/data/schemas';

export default {
  lesson: 'choosing-a-database',
  q1: {
    prompt:
      'A metrics service writes 200,000 small data points a second, never updates them, reads recent time ranges for one series at a time, and expires everything after 14 days. You compare a B-tree engine with an LSM-tree engine using time-window compaction. What is the main trade-off?',
    options: [
      {
        id: 'A',
        text: 'The LSM engine turns writes into sequential appends and drops expired files whole, but a range read may merge several files and compaction competes for disk. The B-tree engine reads a range more cheaply, but every insert pays random page writes and index upkeep, and expiry means bulk deletes and cleanup.',
        correct: true,
        why: 'This is the core trade. LSM engines were designed for high insert rates: they defer and batch work, paying for it with read amplification and background compaction. Time-window compaction suits data that expires by age. A B-tree engine updates pages in place, which favours reads; for a firehose of inserts it pays in write amplification, and in PostgreSQL deletes leave work for vacuum unless you drop whole partitions.',
      },
      {
        id: 'B',
        text: 'The LSM engine is not durable, because recent writes sit in memory.',
        correct: false,
        why: 'Recent writes sit in the memtable, but they are also appended to a log (RocksDB’s logfile, Cassandra’s commit log), which is replayed after a crash. Durability depends on when that log is forced to disk, exactly as for a B-tree engine’s write-ahead log.',
      },
      {
        id: 'C',
        text: 'The B-tree engine is faster for writes, because it updates pages in place instead of rewriting files.',
        correct: false,
        why: 'Updating in place means random page writes, page splits and whole-page writes for small changes. That is why the LSM-tree paper was motivated by the cost of maintaining a B-tree index under a high insert rate.',
      },
      {
        id: 'D',
        text: 'With Bloom filters, LSM range reads cost the same as B-tree range reads.',
        correct: false,
        why: 'Bloom filters answer “is this exact key possibly in this file?”, so they help point lookups. RocksDB’s tuning guide says they are not useful for range scans, which must check every file that might hold part of the range.',
      },
    ],
  },
  q2: {
    prompt:
      'A team uses a Cassandra table as a job queue: workers read the oldest jobs from one partition per job type, process them and delete them. The queue is never longer than a few thousand jobs, yet over a week reads of the queue get slower and slower, the logs warn about tombstones, and disk use keeps growing. What is going on, and what do you do?',
    modelAnswer: `**What is going on.** In Cassandra a delete is a write: it inserts a tombstone. Tombstones stay until their grace period has passed (ten days by default) and a compaction runs. Each read of “the oldest jobs” starts at the front of the partition and has to step over every tombstone left by jobs already processed: thousands an hour, millions over a week. The visible queue is short; the partition is not. Disk grows for the same reason: deleted jobs still take space until compaction removes them.

**Short term.**

1. Stop reading over the dead range: partition the queue by type plus a time bucket (an hour, say), and have workers read only current buckets.
2. If repairs run more often than the grace period, the grace period can be shortened, as Discord did for its messages; never shorten it below the repair interval, or deleted data can come back.

**The real fix.** A queue is delete-heavy, which is the worst case for an LSM store: every delete is extra data until compaction. Move it to a system built for queues (Lesson 24 covers them), or to a relational table if volume is modest. Keep Cassandra for append-mostly data such as an event history.`,
    rubric: [
      {
        id: 'tombstones',
        criterion:
          'Explains that deletes create tombstones that reads must step over until compaction after the grace period',
        points: 2,
      },
      {
        id: 'short-term',
        criterion:
          'Proposes a short-term fix such as time buckets so reads skip dead ranges, or a safe change to the grace period',
        points: 1,
      },
      {
        id: 'fit',
        criterion:
          'Recognises a delete-heavy queue as a poor fit for an LSM store and moves it to a better-suited system',
        points: 1,
      },
      {
        id: 'disk',
        criterion: 'Explains why disk grows although the visible queue is small',
        points: 1,
      },
    ],
  },
  q3: {
    prompt:
      'Your company runs one PostgreSQL cluster for orders, user profiles, a product catalogue and login sessions. A new activity feed is expected to write 30,000 events a second at peak and keep a year of history. Leadership asks whether to “move to NoSQL”. What do you recommend, and how do you justify it?',
    modelAnswer: `**Not a blanket move: one decision per workload.**

- **Orders and profiles stay in PostgreSQL.** They need transactions and constraints, the questions keep changing, and the team knows how to run it. Moving them buys nothing and risks correctness.
- **The catalogue stays,** unless measurement shows read load hurting orders; then add read replicas or a cache before anything else.
- **Sessions:** fine in PostgreSQL at modest load; if they dominate writes, move them to Redis, choosing a persistence setting deliberately (with \`appendfsync everysec\` a crash can lose about a second of sessions, which users tolerate).
- **The activity feed is the real question.** Work the numbers: 30,000 events a second at, say, 500 bytes is about 15 MB a second at peak; a year of history is tens of terabytes. It is append-only, read per user and time range, and expired by age. That favours an LSM wide-column store partitioned by user and time bucket with time-window compaction, or a separate PostgreSQL cluster partitioned by time if the team’s experience matters more than headroom. Either way it does not share a database with orders.

**Justify it with the checklist:** access patterns, consistency needs, numbers, engine fit, and what the team can operate. Name the cost of one more store (backups, monitoring, upgrades, on-call) and a migration plan for the feed: dual-write or backfill, verify, cut over. Write down the numbers that would make you revisit the decision.`,
    rubric: [
      {
        id: 'per-workload',
        criterion:
          'Decides per workload instead of moving everything, and keeps transactional data relational',
        points: 2,
      },
      {
        id: 'numbers',
        criterion:
          'Sizes the activity feed and ties the engine choice to its write rate and access pattern',
        points: 1,
      },
      {
        id: 'ops-cost',
        criterion: 'Weighs the team’s operational experience and the cost of another data store',
        points: 1,
      },
      {
        id: 'plan',
        criterion: 'Gives a migration or rollout plan and the conditions for revisiting the choice',
        points: 1,
      },
    ],
  },
} satisfies Quiz;
