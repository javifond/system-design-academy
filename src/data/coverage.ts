import type { CurriculumLesson } from './curriculum';

/**
 * Where every topic of the original 26 lessons went, so the compression to nine orphans nothing.
 * Used by coverage.test.ts only: pages never import it. The originals are in archive/lessons-26/.
 */
export interface OriginalLesson {
  number: number;
  slug: string;
  /** Slug of the condensed lesson that replaces it. */
  lesson: CurriculumLesson['slug'];
  /**
   * Each H3 of the original → the H3 of the condensed lesson that covers it. "Failure modes" and
   * "When not to use it" are left out: every lesson has both, and they map to themselves.
   */
  topics: Readonly<Record<string, string>>;
}

export const ORIGINAL_LESSONS: readonly OriginalLesson[] = [
  {
    number: 1,
    slug: 'client-server-request-lifecycle',
    lesson: 'request-path',
    topics: {
      'The walk, hop by hop': 'The walk, hop by hop',
      'Where the time goes': 'Setting up a connection: TCP, TLS, QUIC',
      'Never trust the client': 'Stateless servers, untrusted clients',
      'Stateless vs stateful app servers': 'Stateless servers, untrusted clients',
    },
  },
  {
    number: 2,
    slug: 'http-https',
    lesson: 'request-path',
    topics: {
      'What every version shares': 'HTTP/1.1, HTTP/2, HTTP/3',
      'HTTP/1.1, HTTP/2, HTTP/3': 'HTTP/1.1, HTTP/2, HTTP/3',
      'What HTTPS adds': 'HTTPS in practice',
      'Caching: fast and correct': 'Caching: fast without leaking',
    },
  },
  {
    number: 3,
    slug: 'dns',
    lesson: 'request-path',
    topics: {
      'Who answers a lookup': 'DNS: who answers, and for how long',
      'Records you will use': 'DNS records and the apex rule',
      'TTLs: why every change takes time': 'DNS: who answers, and for how long',
      'Transport and privacy': 'DNS: who answers, and for how long',
      'Routing traffic with DNS': 'Steering traffic with DNS',
    },
  },
  {
    number: 4,
    slug: 'latency-vs-throughput',
    lesson: 'capacity-and-scaling',
    topics: {
      'Two different questions': 'Latency and throughput',
      'Little’s Law ties them together': 'Little’s Law and queues',
      'Queues: why latency climbs before 100%': 'Little’s Law and queues',
      'Percentiles, not averages': 'Percentiles and honest measurement',
      'Batching: trading latency for throughput': 'Latency and throughput',
      'Bandwidth is not throughput': 'Latency and throughput',
      'Numbers to keep in your head': 'Estimating capacity',
      'Estimating on the back of an envelope': 'Estimating capacity',
      'Measuring it honestly': 'Percentiles and honest measurement',
    },
  },
  {
    number: 5,
    slug: 'availability-sla-math',
    lesson: 'capacity-and-scaling',
    topics: {
      'SLI, SLO, SLA': 'SLI, SLO, SLA and error budgets',
      'Measuring availability': 'SLI, SLO, SLA and error budgets',
      'Nines into downtime': 'SLI, SLO, SLA and error budgets',
      'Error budgets': 'SLI, SLO, SLA and error budgets',
      'Composing availability': 'Composing availability',
      'The independence assumption': 'Composing availability',
      'Reading an SLA': 'SLI, SLO, SLA and error budgets',
    },
  },
  {
    number: 6,
    slug: 'rest-design-status-codes',
    lesson: 'apis-and-realtime',
    topics: {
      'What REST actually is': 'REST: resources, methods, status codes',
      'Methods are retry contracts': 'REST: resources, methods, status codes',
      'Idempotency keys for `POST`': 'Safe writes: idempotency and lost updates',
      'Status codes clients act on': 'REST: resources, methods, status codes',
      'Long-running work: 202 and a status monitor': 'REST: resources, methods, status codes',
      'Errors: Problem Details': 'REST: resources, methods, status codes',
      'Lost updates and conditional requests': 'Safe writes: idempotency and lost updates',
      Pagination: 'Pagination, versioning, rate limits',
      'Versioning and evolution': 'Pagination, versioning, rate limits',
      'Rate limits': 'Pagination, versioning, rate limits',
    },
  },
  {
    number: 7,
    slug: 'graphql-vs-grpc',
    lesson: 'apis-and-realtime',
    topics: {
      'Two answers to the same cost': 'GraphQL and gRPC',
      'GraphQL on the server': 'GraphQL and gRPC',
      'gRPC between services': 'GraphQL and gRPC',
      'Evolving the contract': 'GraphQL and gRPC',
    },
  },
  {
    number: 8,
    slug: 'api-gateways-bff',
    lesson: 'apis-and-realtime',
    topics: {
      'What the gateway is for': 'Gateways and BFFs',
      'Rate limiting': 'Pagination, versioning, rate limits',
      'Backends for frontends': 'Gateways and BFFs',
      'GraphQL federation as the alternative': 'Gateways and BFFs',
      'Timeouts across layers': 'Timeouts across layers',
    },
  },
  {
    number: 9,
    slug: 'long-polling-websockets-sse',
    lesson: 'apis-and-realtime',
    topics: {
      'Four ways to get news from the server': 'Pushing data: long polling, SSE, WebSockets',
      'Long polling': 'Pushing data: long polling, SSE, WebSockets',
      'Server-sent events': 'Pushing data: long polling, SSE, WebSockets',
      WebSockets: 'Pushing data: long polling, SSE, WebSockets',
      'Long-lived connections on the server': 'Running long-lived connections',
      'Mobile apps in the background': 'Running long-lived connections',
    },
  },
  {
    number: 10,
    slug: 'relational-model-indexes',
    lesson: 'storage-and-transactions',
    topics: {
      'Relations, keys and joins': 'The relational model',
      'Normalised vs denormalised': 'The relational model',
      'What a B-tree index buys you': 'Indexes: what they buy and cost',
      'Covering indexes and index-only scans': 'Indexes: what they buy and cost',
      'Every index is paid for on every write': 'Indexes: what they buy and cost',
      'Heap tables vs clustered indexes': 'Indexes: what they buy and cost',
      'Reading a plan: `EXPLAIN` and `EXPLAIN ANALYZE`': 'Reading plans and fixing slow queries',
      'Two slow patterns that no index fixes': 'Reading plans and fixing slow queries',
      'Changing indexes on a live table': 'Reading plans and fixing slow queries',
      'A real case: GitLab.com, 24 October 2020': 'Reading plans and fixing slow queries',
    },
  },
  {
    number: 11,
    slug: 'acid-isolation-levels',
    lesson: 'storage-and-transactions',
    topics: {
      'What each letter promises': 'ACID and the anomalies',
      'Five anomalies': 'ACID and the anomalies',
      'Standard names, different engines': 'Isolation levels by engine',
      'Try it': 'Isolation levels by engine',
      'Fixing lost updates': 'Preventing lost updates and write skew',
      'Write skew needs more than row locks': 'Preventing lost updates and write skew',
      'Retrying safely': 'Preventing lost updates and write skew',
    },
  },
  {
    number: 12,
    slug: 'document-wide-column-key-value',
    lesson: 'storage-and-transactions',
    topics: {
      'Four data models, from the source papers': 'Key-value, document and wide-column stores',
      'Design from access patterns, not from entities': 'Designing from access patterns',
      'Partitions: the unit of scale and of trouble': 'Designing from access patterns',
      'Secondary indexes lag the table': 'Designing from access patterns',
      'Embedding vs referencing': 'Designing from access patterns',
      'Transactions where they exist': 'Key-value, document and wide-column stores',
      'Redis persistence: what each setting can lose': 'Key-value, document and wide-column stores',
    },
  },
  {
    number: 13,
    slug: 'choosing-a-database',
    lesson: 'storage-and-transactions',
    topics: {
      'Two engine families': 'B-tree vs LSM-tree',
      'Amplification: the three costs': 'B-tree vs LSM-tree',
      'Deletes are writes: tombstones': 'B-tree vs LSM-tree',
      'Durability: the log, `fsync` and torn pages': 'B-tree vs LSM-tree',
      'Housekeeping you cannot skip': 'B-tree vs LSM-tree',
      'A checklist for choosing': 'Choosing and changing a database',
      'Migrations: why teams change engines': 'Choosing and changing a database',
      'A real case: Mandrill, February 2019': 'B-tree vs LSM-tree',
    },
  },
  {
    number: 14,
    slug: 'replication-sync-async',
    lesson: 'replication-and-sharding',
    topics: {
      'Why keep copies': 'Why copy, why split',
      'Leader and followers': 'Why copy, why split',
      'When does the client hear “committed”?': 'Sync, async and quorum commit',
      'What users see when followers lag': 'Replication lag and what users see',
      Failover: 'Failover',
    },
  },
  {
    number: 15,
    slug: 'sharding-partitioning',
    lesson: 'replication-and-sharding',
    topics: {
      'Three words people mix up': 'Why copy, why split',
      'Partitioning on one server first': 'Shard keys and partitioning schemes',
      'The shard key': 'Shard keys and partitioning schemes',
      'Range, hash or directory': 'Shard keys and partitioning schemes',
      'Routing: who knows where a row lives': 'Routing, cross-shard queries and resharding',
      'Queries and transactions that cross shards': 'Routing, cross-shard queries and resharding',
      Resharding: 'Routing, cross-shard queries and resharding',
      'Hot keys': 'Shard keys and partitioning schemes',
    },
  },
  {
    number: 16,
    slug: 'consistent-hashing',
    lesson: 'replication-and-sharding',
    topics: {
      'Why `hash mod N` breaks when N changes': 'Consistent hashing',
      'The hash ring': 'Consistent hashing',
      'Virtual nodes': 'Consistent hashing',
      'Alternatives to the ring': 'Consistent hashing',
      'Where you meet it': 'Consistent hashing',
    },
  },
  {
    number: 17,
    slug: 'consistency-patterns',
    lesson: 'consistency-and-caching',
    topics: {
      'A spectrum, not a switch': 'The consistency spectrum',
      'Quorums: N, R and W': 'Quorums and their limits',
      'Why R + W > N is not the whole story': 'Quorums and their limits',
      'Concurrent writes: last writer wins, or merge': 'Concurrent writes',
      'What real systems offer': 'The consistency spectrum',
    },
  },
  {
    number: 18,
    slug: 'cap-pacelc',
    lesson: 'consistency-and-caching',
    topics: {
      'What Brewer said, and what was proved': 'CAP',
      'CAP twelve years later': 'CAP',
      'PACELC: the cost you pay every day': 'PACELC',
      'What a `CP` and an `AP` store do during a partition': 'CAP',
      'Spanner: technically `CP`, available in practice': 'CAP',
    },
  },
  {
    number: 19,
    slug: 'scaling-load-balancers',
    lesson: 'capacity-and-scaling',
    topics: {
      'Scaling up and scaling out': 'Scaling up and scaling out',
      'What a load balancer does': 'Load balancers: L4 and L7',
      'L4 and L7': 'Load balancers: L4 and L7',
      'Choosing a server': 'Load balancers: L4 and L7',
      'Health checks and draining': 'Load balancers: L4 and L7',
      'Sticky sessions': 'Load balancers: L4 and L7',
      Autoscaling: 'Autoscaling',
      'At the edge: L4 load balancers at very large scale': 'Load balancers: L4 and L7',
    },
  },
  {
    number: 20,
    slug: 'caching-strategies-eviction',
    lesson: 'consistency-and-caching',
    topics: {
      'Where caches sit': 'Where caches sit, and how to read and write through them',
      'Reading and writing through a cache':
        'Where caches sit, and how to read and write through them',
      'Invalidation and stale data': 'Invalidation and stampedes',
      'Stampedes and cold caches': 'Invalidation and stampedes',
      'Eviction: what to throw out': 'Eviction',
    },
  },
  {
    number: 21,
    slug: 'availability-patterns',
    lesson: 'availability-and-resiliency',
    topics: {
      'Redundancy is necessary, not sufficient': 'Redundancy that works',
      'Active-passive and active-active': 'Active-passive and active-active',
      'Disaster recovery: RTO, RPO and four strategies': 'Disaster recovery: RTO and RPO',
      'DNS failover and its time to live': 'Disaster recovery: RTO and RPO',
      'Static stability': 'Containing failure: static stability, cells, shuffle sharding',
      'Cells and shuffle sharding': 'Containing failure: static stability, cells, shuffle sharding',
      'Health checks that fail open': 'Redundancy that works',
      'Load shedding and graceful degradation': 'Fallbacks, shedding and degradation',
    },
  },
  {
    number: 22,
    slug: 'resiliency-circuit-breakers',
    lesson: 'availability-and-resiliency',
    topics: {
      'Timeouts come first': 'Timeouts and retries',
      'Retries: what, where and how often': 'Timeouts and retries',
      'Circuit breakers': 'Circuit breakers and bulkheads',
      Bulkheads: 'Circuit breakers and bulkheads',
      'Fallbacks, and why they can hurt': 'Fallbacks, shedding and degradation',
      'Metastable failures: when retries keep a system down':
        'Metastable failures and chaos testing',
      'Chaos engineering': 'Metastable failures and chaos testing',
    },
  },
  {
    number: 23,
    slug: 'monolith-vs-microservices',
    lesson: 'services-and-events',
    topics: {
      'What a microservice is': 'What a split buys and costs',
      'Conway’s law: architecture follows the organisation': 'What a split buys and costs',
      'What a split costs': 'What a split buys and costs',
      'The modular monolith': 'The modular monolith and moving back',
      'Moving back, stated precisely': 'The modular monolith and moving back',
      'Uber: grouping services into domains': 'The modular monolith and moving back',
      'Migrating: the strangler fig': 'Migrating with a strangler fig',
    },
  },
  {
    number: 24,
    slug: 'event-driven-queues',
    lesson: 'services-and-events',
    topics: {
      'Why put a queue between services': 'Queues and logs',
      'Commands and events': 'Queues and logs',
      'Queues and logs': 'Queues and logs',
      'Kafka: topics, partitions, consumer groups': 'Kafka, RabbitMQ, SQS',
      'RabbitMQ: exchanges, acknowledgements, quorum queues': 'Kafka, RabbitMQ, SQS',
      'Amazon SQS: standard, FIFO, visibility timeout': 'Kafka, RabbitMQ, SQS',
      'Delivery guarantees, and where exactly once stops':
        'Delivery guarantees and idempotent consumers',
      'Idempotent consumers': 'Delivery guarantees and idempotent consumers',
      'The transactional outbox': 'Outbox and sagas',
      'Sagas: compensating instead of rolling back': 'Outbox and sagas',
      'Lag, back-pressure and Little’s law': 'Lag and back-pressure',
    },
  },
  {
    number: 25,
    slug: 'structural-design-patterns',
    lesson: 'lld-and-case-studies',
    topics: {
      'Seven ways to put objects together': 'Adapter, facade, proxy, decorator',
      'Adapter: change the shape': 'Adapter, facade, proxy, decorator',
      'Bridge: two dimensions, kept apart': 'Bridge, composite, flyweight',
      'Composite: a leaf and a group answer the same calls': 'Bridge, composite, flyweight',
      'Decorator: same interface, added behaviour': 'Adapter, facade, proxy, decorator',
      'Facade: one simple front': 'Adapter, facade, proxy, decorator',
      'Flyweight: share what is the same': 'Bridge, composite, flyweight',
      'Proxy: same interface, controlled access': 'Adapter, facade, proxy, decorator',
      'Adapter, facade, proxy, decorator: the confusing four': 'Adapter, facade, proxy, decorator',
      'Composition over inheritance': 'Composition and Liskov substitution',
      'Liskov substitution: the rule that makes wrappers safe':
        'Composition and Liskov substitution',
      Exercises: 'Exercises',
    },
  },
  {
    number: 26,
    slug: 'case-studies',
    lesson: 'lld-and-case-studies',
    topics: {
      'Case 1: Live ride locations': 'Case 1: live ride locations',
      'Case 2: Payments that never charge twice': 'Case 2: payments that never charge twice',
      'Case 3: Failing over to another region': 'Case 3: failing over to another region',
    },
  },
];
