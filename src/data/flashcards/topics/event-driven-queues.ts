import type { Flashcard } from '../../schemas';

const lesson = 'services-and-events';

export default [
  {
    id: 'l24-command-event',
    lesson,
    front: 'Command vs event?',
    back: 'A command asks one handler to do something and can be refused (`ReserveStock`). An event states a fact that happened, for any number of consumers the publisher does not know (`OrderPlaced`).',
    kind: 'trade-off',
  },
  {
    id: 'l24-queue-log',
    lesson,
    front: 'Queue vs log?',
    back: 'A queue gives each message to one consumer and deletes it on acknowledgement. A log keeps messages for a retention period; each consumer group tracks its own offset and can replay.',
    kind: 'trade-off',
  },
  {
    id: 'l24-partitions',
    lesson,
    front: 'Where does Kafka guarantee order, and how do you choose the key?',
    back: 'Only within a partition. Messages with the same key go to the same partition, so key by whatever must stay in order: the order, the account, the vehicle.',
    kind: 'concept',
  },
  {
    id: 'l24-consumer-group',
    lesson,
    front: 'Ten consumers in one group read a topic with six partitions. How many work?',
    back: 'Six. Each partition goes to exactly one consumer in the group, so four sit idle. Add partitions to scale further. Kafka 4.2’s share groups are the exception.',
    kind: 'number',
  },
  {
    id: 'l24-auto-commit',
    lesson,
    front: 'When can Kafka’s default automatic offset commit lose a message?',
    back: 'When you poll again before finishing the records from the last poll, for example by handing them to other threads: the committed offset can get ahead of what you processed. Then commit yourself, after processing.',
    kind: 'concept',
  },
  {
    id: 'l24-rebalance',
    lesson,
    front: 'Kafka’s new consumer rebalance protocol: since when, and is it on by default?',
    back: 'Generally available since Kafka 4.0, fully incremental. Not enabled by default for the Java consumer: set `group.protocol=consumer`. Also, 4.0 removed ZooKeeper; only KRaft mode remains.',
    kind: 'number',
  },
  {
    id: 'l24-semantics',
    lesson,
    front: 'At most once, at least once, exactly once: what decides which you get?',
    back: 'When the consumer records progress. Before processing: a crash loses the message. After: a crash repeats it. Atomically with the result: exactly once, within the system that supports it.',
    kind: 'concept',
  },
  {
    id: 'l24-exactly-once',
    lesson,
    front: 'Where does Kafka’s exactly once stop?',
    back: 'It covers reading, processing and writing Kafka topics (Kafka Streams, or transactions with read_committed). A database write, an email or a webhook needs your own idempotency.',
    kind: 'concept',
  },
  {
    id: 'l24-idempotent',
    lesson,
    front: 'Three ways to make a consumer idempotent?',
    back: 'Messages that carry the new state (set, not add); a processed-message ID table written in the same transaction as the effect; or conditional writes on a version.',
    kind: 'concept',
  },
  {
    id: 'l24-outbox',
    lesson,
    front: 'What is the transactional outbox for?',
    back: 'Saving data and publishing an event atomically: write both the change and an outbox row in one local transaction, and let a relay publish. Consumers still de-duplicate, because the relay may publish twice.',
    kind: 'concept',
  },
  {
    id: 'l24-sqs-visibility',
    lesson,
    front: 'Amazon SQS visibility timeout: default, and what happens when processing takes longer?',
    back: '30 seconds. A message not deleted in time becomes visible again and another consumer can take it, so you process it twice. Raise or extend the timeout, and be idempotent anyway.',
    kind: 'number',
  },
  {
    id: 'l24-saga',
    lesson,
    front: 'What is a saga, and what makes its compensations safe?',
    back: 'A sequence of local transactions, one per service, each triggering the next by an event or command; if a step fails, compensations undo the earlier ones in business terms (release, refund, cancel). Compensations must be idempotent and retryable, and steps that cannot be undone go last. Coordinate by choreography (events) or an orchestrator (commands), each step published through an outbox.',
    kind: 'concept',
  },
  {
    id: 'l24-littles-law',
    lesson,
    front:
      'Lag is 20,000 messages and consumers drain 1,000 a second. How long does a new message wait?',
    back: 'About 20 seconds: lag ÷ consumption rate, because it waits behind every message ahead of it. That is drain arithmetic, exact while the rate holds. Little’s law (L = λW) is different: it uses the arrival rate and holds on average, in a steady state.',
    kind: 'number',
  },
] satisfies Flashcard[];
