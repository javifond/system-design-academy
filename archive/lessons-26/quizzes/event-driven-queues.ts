import type { Quiz } from '../../../src/data/schemas';

export default {
  lesson: 'event-driven-queues',
  q1: {
    prompt:
      'Order events must be processed in order for each order. The peak is 5,000 events a second, each consumer handles 50 a second, and when a new analytics consumer is added it must replay the last seven days. Which setup fits, and what does it cost?',
    options: [
      {
        id: 'A',
        text: 'A Kafka topic keyed by order ID, with at least 100 partitions so a consumer group can grow to 100 consumers, and retention of at least seven days. The cost is running (or paying for) a cluster, and order holds per order, not across orders.',
        correct: true,
        why: 'The key puts every event for one order in one partition, which keeps their order. 5,000 ÷ 50 = 100 consumers are needed at peak, and a group cannot use more consumers than partitions, so the partition count must be at least 100, with headroom. Retention lets the new consumer group start from seven days back.',
      },
      {
        id: 'B',
        text: 'An Amazon SQS standard queue with 100 consumers.',
        correct: false,
        why: 'Standard queues may deliver out of order and more than once, and a message is gone once it is deleted, so there is nothing to replay for the new consumer.',
      },
      {
        id: 'C',
        text: 'One RabbitMQ classic queue with 100 competing consumers.',
        correct: false,
        why: 'Competing consumers take consecutive messages for the same order in parallel, so per-order order is lost. Acknowledged messages are deleted, so there is no replay, and since RabbitMQ 4.0 classic queues are not replicated.',
      },
      {
        id: 'D',
        text: 'A Kafka topic with one partition, so that every event is in strict order.',
        correct: false,
        why: 'One partition means at most one consumer in the group, about 50 events a second against 5,000 arriving: lag grows by roughly 4,950 events every second. Global order is not required; per-order order is.',
      },
    ],
  },
  q2: {
    prompt:
      'An email service consumes from an Amazon SQS standard queue with the default visibility timeout and a dead-letter queue after 10 receives. After a marketing launch, some customers get the same email three or four times, the queue grows all day, and the dead-letter queue stays empty. At peak the email provider’s slow interface makes each message take 20 to 60 seconds to process. What is happening, and what do you fix first?',
    modelAnswer: `**What is happening.**

1. **The visibility timeout is shorter than the processing time.** The default is 30 seconds. A message that takes 45 seconds becomes visible again before the first consumer deletes it, and another consumer sends the same email. That is the duplicate.
2. **Duplicates feed the backlog.** Every reappearing message is processed again, so consumers spend part of their capacity redoing work while new messages keep arriving. The queue grows.
3. **The dead-letter queue stays empty** because each message is received three or four times and then succeeds, which is under the limit of 10. Nothing is failing; it is being repeated.

**Fix, in this order.**

1. **Stop the duplicates now:** raise the visibility timeout above the worst processing time, or extend it while a message is being worked on (\`ChangeMessageVisibility\`).
2. **Make sending idempotent, as far as email allows:** derive a key from the message ID (or the email’s natural key, such as campaign and recipient) and pass it to the provider as an idempotency key, so the provider drops a repeat. That is the only way to remove duplicates. If the provider takes no key, a table of sent keys in your own database narrows the gap but cannot close it: there is a window between sending and recording. Record first and a crash in that window loses the email (at most once); send first and a crash sends it again (at least once). For marketing email, send first and accept a rare duplicate. A longer visibility timeout reduces duplicates; it does not remove them.
3. **Apply back-pressure:** cap concurrent sends at the provider’s rate limit, so slow calls do not pile up, and scale consumers within that limit.
4. **Alert on the age of the oldest message,** not only on the queue length.`,
    rubric: [
      {
        id: 'visibility',
        criterion:
          'Identifies the 30-second default visibility timeout being shorter than processing as the cause of the duplicates',
        points: 2,
      },
      {
        id: 'backlog',
        criterion:
          'Explains that repeated processing eats capacity and grows the queue, and why the dead-letter queue stays empty',
        points: 1,
      },
      {
        id: 'idempotent',
        criterion:
          'Passes the provider a key derived from the message ID, names the window between sending and recording (record first: at most once; send first: at least once), and does not rely only on a longer timeout',
        points: 1,
      },
      {
        id: 'pressure',
        criterion: 'Limits concurrency to the provider’s rate and alerts on message age',
        points: 1,
      },
    ],
  },
  q3: {
    prompt:
      'Design how an online shop’s order service publishes events to inventory, email, search and analytics. Requirements: no event may be lost even if the broker is unavailable for an hour; inventory must see one order’s events in order; customers must not get the same email twice; analytics may lag by minutes; and a new consumer must be able to backfill the last 30 days.',
    modelAnswer: `**Publishing.** The order service writes each order change and an outbox row in the same database transaction. A relay (change data capture, or polling the outbox) publishes outbox rows to the broker and retries until it succeeds. If the broker is down for an hour, rows accumulate in the outbox and nothing is lost; size the outbox table and alert on its age.

**The broker.** A Kafka topic for order events, keyed by order ID so each order’s events stay in one partition, in order. Partitions sized for the peak rate divided by what one consumer handles, with headroom. Retention of at least 30 days for backfills, or a compacted topic plus an archive if only current state matters.

**Consumers.** One consumer group per consumer (inventory, email, search, analytics), each with its own offsets, so a slow analytics job never delays inventory.
- **Inventory:** processes in partition order, records each event ID in the same transaction as the stock change, and skips duplicates.
- **Email:** passes the email provider an idempotency key derived from the event ID, so a redelivered event does not send twice. If the provider takes no key, nothing can promise “never twice”: a table of sent event IDs narrows duplicates, but there is a window between sending and recording. Record first and a crash loses the email (at most once); send first and a crash repeats it (at least once). For an order confirmation, send first and accept a rare duplicate.
- **Search and analytics:** idempotent upserts; analytics can batch.

**Failures.** Retries with backoff; after a few attempts, a dead-letter topic per consumer with an alert, so one bad event does not stall a partition. Alert on lag per consumer group, in messages and seconds.

**Evolution.** Event schemas change only in backwards-compatible ways, with a version field, so old consumers keep working.`,
    rubric: [
      {
        id: 'outbox',
        criterion:
          'Uses a transactional outbox (no dual write), so a broker outage delays events instead of losing them',
        points: 2,
      },
      {
        id: 'ordering',
        criterion:
          'Keys by order ID for per-order ordering and sizes partitions for the peak and the consumer count',
        points: 1,
      },
      {
        id: 'idempotency',
        criterion:
          'Makes inventory idempotent by recording the event ID in the stock change’s transaction, and email by passing the provider a key derived from the event ID, naming the window between sending and recording; delivery is at least once',
        points: 2,
      },
      {
        id: 'isolation',
        criterion:
          'Separate consumer groups, retention or compaction for the 30-day backfill, dead-letter handling and lag alerts',
        points: 1,
      },
    ],
  },
} satisfies Quiz;
