import type { Flashcard } from '../schemas';

const lesson = 'document-wide-column-key-value';

export default [
  {
    id: 'l12-models',
    lesson,
    front: 'Key-value vs wide-column vs document: what is the unit you read?',
    back: 'Key-value: one value by its key. Wide-column: a partition, located by its partition key, with rows sorted by a clustering (sort) key. Document: one self-contained record, often with nested data.',
    kind: 'trade-off',
  },
  {
    id: 'l12-dynamo',
    lesson,
    front: 'What did Amazon build Dynamo for, and what did it give up?',
    back: 'Services that only need primary-key access, such as shopping carts, with an “always writeable” store that accepts writes even during failures. It gave up strong consistency: replicas converge eventually, and merged carts can show deleted items again.',
    kind: 'concept',
  },
  {
    id: 'l12-bigtable',
    lesson,
    front: 'Bigtable’s data model in one sentence?',
    back: 'A sparse, distributed, persistent multi-dimensional sorted map, indexed by row key, column key and timestamp. Rows are sorted by key and split into tablets, the unit of distribution.',
    kind: 'concept',
  },
  {
    id: 'l12-access-patterns',
    lesson,
    front: 'Where does data modelling start in DynamoDB or Cassandra?',
    back: 'With the questions. List every access pattern, then choose keys so each is answered from one partition. A question the keys can’t answer needs a new index or table.',
    kind: 'concept',
  },
  {
    id: 'l12-limits',
    lesson,
    front: 'Size limits to design around?',
    back: 'DynamoDB items: 400 KB, attribute names included. MongoDB documents: 16 mebibytes. Cassandra partitions: under about 100,000 values and 100 MB (the docs’ rule of thumb).',
    kind: 'number',
  },
  {
    id: 'l12-bucketing',
    lesson,
    front: 'How do you stop a partition growing for ever?',
    back: 'Add a bucket to the partition key, usually a time window derived from the item’s id or timestamp. Discord uses ((channel_id, bucket), message_id), about ten days per bucket.',
    kind: 'concept',
  },
  {
    id: 'l12-partition-ceiling',
    lesson,
    front: 'DynamoDB’s throughput ceiling per partition?',
    back: '3,000 read units and 1,000 write units a second. Adaptive capacity can give one hot item the whole partition, but no more.',
    kind: 'number',
  },
  {
    id: 'l12-hot-key',
    lesson,
    front: 'Three fixes for a hot key?',
    back: 'Write sharding (add a suffix to spread one key over several, then merge on read); a cache with request coalescing in front of hot reads; or a key with more distinct values.',
    kind: 'concept',
  },
  {
    id: 'l12-gsi',
    lesson,
    front: 'Why might a just-written item be missing from a DynamoDB query?',
    back: 'The query used a global secondary index. Those are updated asynchronously and support only eventually consistent reads; read by primary key, or design for the lag.',
    kind: 'concept',
  },
  {
    id: 'l12-embed',
    lesson,
    front: 'Embed or reference in a document store?',
    back: 'Embed data you read together and that stays small. Reference when the child side has high cardinality or grows without bounds, or the document will hit its size limit.',
    kind: 'trade-off',
  },
  {
    id: 'l12-transactions',
    lesson,
    front: 'Transactions in MongoDB, DynamoDB and Cassandra?',
    back: 'MongoDB: single-document writes are atomic; multi-document transactions cost more. DynamoDB: up to 100 actions all-or-nothing. Cassandra: single-partition compare-and-swap, at a noticeable cost.',
    kind: 'concept',
  },
  {
    id: 'l12-redis',
    lesson,
    front: 'What can Redis lose in a crash?',
    back: 'Snapshots only: minutes. `appendfsync everysec` (default): about one second. `appendfsync no`: what the operating system had not flushed, typically up to 30 seconds on Linux. `always`: nothing acknowledged, but very slow.',
    kind: 'number',
  },
] satisfies Flashcard[];
