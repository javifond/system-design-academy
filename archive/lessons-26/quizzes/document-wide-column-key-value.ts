import type { Quiz } from '../../../src/data/schemas';

export default {
  lesson: 'document-wide-column-key-value',
  q1: {
    prompt:
      'You store temperature readings in DynamoDB: 50,000 sensors each send one reading a second, and the dashboard shows one sensor’s readings for a chosen time range. Which key design fits best?',
    options: [
      {
        id: 'A',
        text: 'Partition key: sensor id plus a day bucket. Sort key: the reading’s timestamp.',
        correct: true,
        why: 'Writes spread across 50,000 sensors, about one write a second each, far below a partition’s 1,000 writes a second. The dashboard’s question is answered by one key and a range on the sort key. The day bucket keeps each partition bounded however long a sensor lives; a range that spans days reads one bucket per day.',
      },
      {
        id: 'B',
        text: 'Partition key: the date. Sort key: sensor id plus timestamp.',
        correct: false,
        why: 'Every write of the day goes to one partition key: 50,000 writes a second against a ceiling of 1,000 per partition. A textbook hot partition.',
      },
      {
        id: 'C',
        text: 'Partition key: a random id per reading. The dashboard scans the table and filters by sensor.',
        correct: false,
        why: 'Writes spread perfectly, but the only question the table can answer is “give me reading X”. A scan reads the whole table, which grows by 4 billion items a day, for every chart.',
      },
      {
        id: 'D',
        text: 'One item per sensor, with its readings appended to a list attribute.',
        correct: false,
        why: 'The item grows without limit and hits DynamoDB’s 400 KB item size within hours, and every append rewrites one ever-larger item on one partition.',
      },
    ],
  },
  q2: {
    prompt:
      'A social app keeps each post’s like count in Redis as the only copy, incremented with `INCR`, with persistence set to snapshots every 15 minutes. Profiles live in DynamoDB, one item per user. Two incidents in one week: after a Redis crash, like counts went back by up to a quarter of an hour; and whenever a celebrity posts, reads of the celebrity’s profile item are throttled while the table as a whole is barely busy. What happened, and what do you fix?',
    modelAnswer: `**The like counts.** With snapshots only, Redis saves the dataset at intervals, and the docs warn you should be prepared to lose the latest minutes of data. A crash just before the next snapshot loses up to 15 minutes of increments. Either turn on the append-only file with \`appendfsync everysec\` (the default policy, which can lose about a second), or stop treating Redis as the only copy: write counts to a durable store in batches and use Redis as a cache that can be rebuilt.

**The celebrity profile.** One item lives in one partition, and a partition has a ceiling: 3,000 read units and 1,000 write units a second in DynamoDB. Millions of followers opening the same profile at once hit that ceiling. The rest of the table is idle, so adding capacity doesn’t help, and adaptive capacity can give one item at most the whole partition. This is a hot key.

**Fixes for the hot key.**

1. Put a cache in front of profile reads, with request coalescing so a burst of identical reads becomes one database read.
2. Serve the public part of popular profiles from a CDN with a short TTL.
3. Keep frequently changing counters (followers, likes) out of the profile item, so the item rarely changes and caches well.`,
    rubric: [
      {
        id: 'snapshot-loss',
        criterion: 'Explains that snapshot-only persistence loses up to one interval of writes',
        points: 1,
      },
      {
        id: 'durability-choice',
        criterion:
          'Chooses the append-only file with a stated `appendfsync` setting, or a durable store with Redis as a cache',
        points: 1,
      },
      {
        id: 'hot-key',
        criterion:
          'Diagnoses a hot key against the per-partition throughput ceiling, and explains why more table capacity does not help',
        points: 2,
      },
      {
        id: 'cache',
        criterion: 'Caches and coalesces reads of the hot item, or serves it from the edge',
        points: 1,
      },
    ],
  },
  q3: {
    prompt:
      'Design storage for a support desk’s conversations in DynamoDB or Cassandra. Each ticket has a conversation; a few have thousands of messages. Customers read a ticket’s conversation, oldest first. Agents list their open tickets, most recently active first. Write down the access patterns, the keys, the limits you design around, and how you handle the agents’ list.',
    modelAnswer: `**Access patterns first.**

1. Read a ticket’s messages in order, paged.
2. Post a message to a ticket.
3. List an agent’s open tickets by last activity, newest first.
4. Read or update one ticket’s header (status, assignee).

**Messages.** Partition key: ticket id. Sort key: message time plus message id. Each message is its own item or row, never an array inside the ticket: a busy ticket would reach DynamoDB’s 400 KB item size. Thousands of short messages stay well under Cassandra’s rule of thumb of 100 MB per partition; if some tickets could grow without bound, add a bucket by month.

**Agents’ open tickets.** This question needs a different key, so it gets its own structure: a table (or a DynamoDB global secondary index) partitioned by agent id, sorted by last activity, holding only open tickets. Posting a message updates the ticket’s last activity. In DynamoDB the index is updated asynchronously, so a just-answered ticket may sit in the wrong place for a moment; that is fine for a list, and the agent’s own client can show its change at once. To keep the message and the ticket’s last activity in step, write both in one \`TransactWriteItems\` call, or accept a short lag.

**What I avoid.** Unbounded items, a partition key with few values (such as status), and scans for any regular screen.`,
    rubric: [
      {
        id: 'patterns',
        criterion: 'Lists the access patterns before choosing keys',
        points: 1,
      },
      {
        id: 'messages',
        criterion:
          'Keys messages by ticket with a sort key, as separate items, bounded against the store’s limits',
        points: 1,
      },
      {
        id: 'agent-list',
        criterion:
          'Serves the agents’ list from a second table or index keyed by agent, and handles its lag',
        points: 2,
      },
      {
        id: 'avoid',
        criterion: 'Avoids unbounded items, low-cardinality partition keys and scans',
        points: 1,
      },
    ],
  },
} satisfies Quiz;
