import type { GlossaryDraft } from './glossary';

/** Week 6 glossary entries. Kept in its own file so parallel weeks don't edit the same lines. */
export const GLOSSARY_WEEK_6: GlossaryDraft[] = [
  {
    id: 'sms',
    term: 'SMS',
    expansion: 'Short Message Service',
    short: 'Text messages sent to a mobile phone number through a carrier.',
    definition:
      'Text messages delivered to a phone number over mobile networks. Services send them through a provider’s web interface, which rate-limits callers and may fail or deliver late, so a notification system queues them per channel and retries with backoff.',
    lesson: 'event-driven-queues',
  },
  {
    id: 'sqs',
    term: 'SQS',
    expansion: 'Amazon Simple Queue Service',
    short:
      'Amazon’s managed message queue: standard queues (at least once, best-effort order) and FIFO queues (ordered per group).',
    definition:
      'A managed queue on AWS. Standard queues deliver at least once and may reorder; FIFO queues keep order within a message group. A received message is hidden for a visibility timeout (30 seconds by default) and reappears if the consumer does not delete it in time.',
    lesson: 'event-driven-queues',
  },
  {
    id: 'consumer-group',
    term: 'Consumer group',
    short:
      'Kafka consumers that share a topic’s partitions, each partition read by exactly one member at a time.',
    definition:
      'A set of Kafka consumers that divide a topic’s partitions between them so each message is processed by one member. Each partition goes to exactly one consumer in the group, so consumers beyond the partition count sit idle; a different group reads the same topic independently, with its own offsets.',
    lesson: 'event-driven-queues',
    aliases: ['consumer groups'],
  },
  {
    id: 'consumer-lag',
    term: 'Consumer lag',
    short: 'How far a consumer is behind the newest message, in messages or seconds.',
    definition:
      'The gap between the newest message in a partition or queue and the last one a consumer has processed. It grows by the difference whenever producers outpace consumers and shrinks only as fast as spare consumer capacity allows.',
    lesson: 'event-driven-queues',
    aliases: ['lag'],
  },
  {
    id: 'transactional-outbox',
    term: 'Transactional outbox',
    short:
      'Writing an event to an outbox table in the same transaction as the data change, then publishing it separately.',
    definition:
      'A way to publish events reliably: the service writes its data change and an outbox row describing the event in one local database transaction, and a relay (polling, or change data capture) publishes the outbox rows to the broker. A crash can no longer save the change without the event or the reverse; consumers still de-duplicate, because the relay may publish twice.',
    lesson: 'event-driven-queues',
    aliases: ['outbox', 'outbox pattern'],
  },
  {
    id: 'littles-law',
    term: 'Little’s law',
    short:
      'In a steady state, items in a system = arrival rate × average time each spends there (L = λW).',
    definition:
      'Proved by John Little in 1961: for a system in a steady state, the average number of items inside equals the arrival rate times the average time each item spends inside. It is a long-run average, and it uses the arrival rate. The wait of one new message behind a backlog is plain drain arithmetic instead: 20,000 messages ahead of it, consumed at 1,000 a second, is about 20 seconds.',
    lesson: 'event-driven-queues',
  },
  {
    id: 's2',
    term: 'S2',
    expansion: 'S2 Geometry library',
    short:
      'A library that divides the sphere into a hierarchy of cells, levels 0 to 30, for spatial indexing.',
    definition:
      'An open-source geometry library that projects the six faces of a cube onto the sphere and splits each cell into four children, recursively, down to level 30 cells about 1 cm across. Cell IDs let you index locations and approximate regions as sets of cells.',
    lesson: 'case-studies',
  },
  {
    id: 'h3',
    term: 'H3',
    short:
      'Uber’s hexagonal hierarchical spatial index: the map divided into hexagonal cells at several resolutions.',
    definition:
      'A spatial index, published by Uber, that divides the map into hexagons at a series of resolutions. A hexagon’s centre is the same distance from each of its six neighbours’ centres, where a square has two distances (edge and corner neighbours), which keeps “nearby” calculations simple. Uber’s own post gives this as a reason for choosing hexagons, but Lesson 26 marks that reading unverified: the post was read only through a summary.',
    lesson: 'case-studies',
  },
  {
    id: 'dom',
    term: 'DOM',
    expansion: 'Document Object Model',
    short:
      'The tree of nodes a browser builds from a page, and the interface scripts use to read and change it.',
    definition:
      'A living web standard that represents a document as a node tree: some nodes, such as elements, can have children, while others are always leaves. Every node shares one interface, which is why Lesson 25 uses it as an example of the composite pattern.',
    lesson: 'structural-design-patterns',
  },
  {
    id: 'v8',
    term: 'V8',
    short: 'Google’s open-source JavaScript engine, used in Chrome and Node.js.',
    definition:
      'The engine that compiles and runs JavaScript in Chrome and Node.js. Objects with the same properties in the same order share a hidden class that describes their shape, which Lesson 25 compares with the flyweight pattern.',
    lesson: 'structural-design-patterns',
  },
  {
    id: 'tc39',
    term: 'TC39',
    expansion: 'Technical Committee 39 of Ecma International',
    short:
      'The committee that maintains the ECMAScript (JavaScript) standard and tracks proposals for new features by stage.',
    definition:
      'The committee that maintains the ECMAScript specification and publishes the list of proposals for new language features with the stage each has reached. In December 2026 that list placed decorators at Stage 2.7, not yet finished.',
    lesson: 'structural-design-patterns',
  },
];
