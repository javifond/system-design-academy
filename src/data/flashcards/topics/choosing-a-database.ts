import type { Flashcard } from '../../schemas';

const lesson = 'storage-and-transactions';

export default [
  {
    id: 'l13-btree-write',
    lesson,
    front: 'How does a B-tree engine write a change?',
    back: 'It appends the change to the write-ahead log and forces that to disk at commit; the data page is updated in place later. A full page is split, moving part of its items to a new page.',
    kind: 'concept',
  },
  {
    id: 'l13-lsm-write',
    lesson,
    front: 'How does an LSM-tree engine write a change?',
    back: 'It appends to a log and inserts into the in-memory memtable. A full memtable is flushed as an immutable sorted file; compaction later merges files and drops overwritten and deleted data.',
    kind: 'concept',
  },
  {
    id: 'l13-lsm-read',
    lesson,
    front: 'How does an LSM-tree engine read a key, and what helps?',
    back: 'Memtable first, then files newest first. Bloom filters skip most files without the key (RocksDB’s default, 10 bits per key, gives about 1% false positives). They don’t help range scans.',
    kind: 'concept',
  },
  {
    id: 'l13-amplification',
    lesson,
    front: 'Write, read and space amplification?',
    back: 'Write: bytes written to storage per byte written to the database. Read: disk reads per query. Space: size on disk per size of data. Compaction strategy trades them against each other.',
    kind: 'concept',
  },
  {
    id: 'l13-btree-vs-lsm',
    lesson,
    front: 'B-tree vs LSM-tree: which is strong where?',
    back: 'B-tree: reads, range scans, many secondary indexes and transactions. LSM-tree: high write rates and append-mostly data, at the cost of read amplification and background compaction.',
    kind: 'trade-off',
  },
  {
    id: 'l13-compaction',
    lesson,
    front: 'Cassandra’s compaction strategies, in one line each?',
    back: 'Size-tiered: the default, a fallback. Leveled: read-heavy, or many updates and deletes. Time-window: data that expires by age. Unified: recommended for new workloads (Cassandra 5.0 docs).',
    kind: 'concept',
  },
  {
    id: 'l13-tombstones',
    lesson,
    front: 'Why are deletes expensive in an LSM store?',
    back: 'A delete writes a tombstone. Reads step over tombstones until they are removed by compaction, which in Cassandra happens only after a grace period (ten days by default). Delete-heavy data is a poor fit.',
    kind: 'concept',
  },
  {
    id: 'l13-fsync',
    lesson,
    front: 'When is a commit really durable?',
    back: 'When its log record has been forced past the operating system’s cache to stable storage (`fsync` or similar), and no volatile disk-controller cache sits in between. Disabling either trades durability for speed.',
    kind: 'concept',
  },
  {
    id: 'l13-torn-pages',
    lesson,
    front: 'How do InnoDB and PostgreSQL survive a half-written page?',
    back: 'InnoDB writes pages to a doublewrite buffer before their real location and recovers a good copy from it. PostgreSQL writes full page images to its write-ahead log before changing a page on disk.',
    kind: 'trade-off',
  },
  {
    id: 'l13-wraparound',
    lesson,
    front: 'What happens if PostgreSQL vacuum falls behind for long enough?',
    back: 'Transaction ids wrap around after about two billion. To prevent data loss, PostgreSQL stops assigning new ones when fewer than three million remain, so the database refuses writes. Monitor transaction-id age.',
    kind: 'number',
  },
  {
    id: 'l13-checklist',
    lesson,
    front: 'The checklist for choosing a data store?',
    back: 'Access patterns; consistency and transactions; numbers (size, rates, growth); engine fit (write- or read-heavy); availability and geography; what the team can operate; the cost of one more store; the way out.',
    kind: 'concept',
  },
  {
    id: 'l13-myrocks',
    lesson,
    front: 'What did Facebook gain moving its user database from InnoDB to MyRocks?',
    back: 'About 50 percent less storage than compressed InnoDB, and far fewer bytes written, because RocksDB has no fixed page size and compresses better. Their workload, their numbers.',
    kind: 'number',
  },
] satisfies Flashcard[];
