# System design foundations: the nine-lesson course

How the original 26 lessons were compressed to nine. The originals are in `archive/lessons-26/`, and
`src/data/coverage.ts` maps every topic heading to its new section; its test fails if one is orphaned.

## Compression matrix

| Old # | Old lesson | New # |
|---|---|---|
| 1 | Client-server and request lifecycle | 1 |
| 2 | HTTP/HTTPS | 1 |
| 3 | DNS | 1 |
| 4 | Latency vs throughput | 2 |
| 5 | Availability and SLA math | 2 |
| 6 | REST design and status codes | 3 |
| 7 | GraphQL vs gRPC | 3 |
| 8 | API gateways and BFF | 3 |
| 9 | Long polling, WebSockets, SSE | 3 |
| 10 | Relational model and indexes | 4 |
| 11 | ACID and isolation levels | 4 |
| 12 | Document, wide-column, key-value stores | 4 |
| 13 | Choosing a database (B-tree vs LSM-tree) | 4 |
| 14 | Replication, sync vs async | 5 |
| 15 | Sharding and partitioning | 5 |
| 16 | Consistent hashing | 5 |
| 17 | Consistency patterns | 6 |
| 18 | CAP and PACELC | 6 |
| 19 | Scaling, L4 vs L7 load balancers | **2** |
| 20 | Caching strategies and eviction | **6** |
| 21 | Availability patterns | 7 |
| 22 | Resiliency and circuit breakers | 7 |
| 23 | Monolith vs microservices | 8 |
| 24 | Event-driven architecture and queues | 8 |
| 25 | Structural design patterns, LLD exercises | 9 |
| 26 | Case studies | 9 |

Two lessons leave their original order. Scaling (19) follows directly from Little's Law and queueing in lesson 2. Caching (20) is a staleness problem, so it sits with consistency in lesson 6.

## Syllabus and milestones

Three weeks, three lessons each. New slugs never reuse an old one, so old saved progress cannot mark a new lesson as done.

| Week | # | Slug | Title | Widgets | Milestone: after it you can |
|---|---|---|---|---|---|
| 1. Requests, capacity, APIs | 1 | `request-path` | The request path: DNS, TLS, HTTP | request-lifecycle | Narrate click to response, and say where it is slow, cached or broken |
| | 2 | `capacity-and-scaling` | Capacity, availability and scaling | availability-calculator | Size a system from numbers, set an SLO, and choose how to scale it |
| | 3 | `apis-and-realtime` | API styles, gateways and real-time | transport-timeline | Pick REST, GraphQL, gRPC or push, and defend the contract |
| 2. Data | 4 | `storage-and-transactions` | Storage engines, indexes and transactions | isolation-simulator | Choose a store and an isolation level from access patterns |
| | 5 | `replication-and-sharding` | Replication, sharding and consistent hashing | replication-lag, hash-ring | Grow data past one machine, and say what fails when you do |
| | 6 | `consistency-and-caching` | Consistency, CAP and caching | cache-eviction | State the staleness each read can tolerate, and design for it |
| 3. Production and design | 7 | `availability-and-resiliency` | Availability and resiliency patterns | circuit-breaker | Keep one failure from becoming an outage |
| | 8 | `services-and-events` | Service boundaries and event-driven design | queue-backlog | Decide when to split, and make async work correct |
| | 9 | `lld-and-case-studies` | LLD patterns and case-study capstone | three LLD exercises | Run a full HLD and LLD interview end to end |

Week milestones:
- **Week 1:** estimate and sketch a read-heavy API. Mock: live match updates or rate limiter.
- **Week 2:** design the data layer and defend its consistency. Mock: seat booking, key-value store or LRU cache.
- **Week 3:** survive failure and finish the interview loop. Mock: URL shortener, notification service or event bus.

## Left in the archive only

Every topic, trade-off table and failure mode was checked against the new lessons, the flashcards and the glossary. These details are only in `archive/lessons-26/` now. None is a topic of its own.

- **Lesson 1:** Let's Encrypt's 64- and 45-day dates; the largest TTL value; Node.js `dns.lookup()`; Slack's first DNSSEC attempt.
- **Lesson 2:** Google's 1,800 ms to 74 ms hedging example; Nagle with delayed acknowledgements; Kafka's `batch.size`; Amazon's typical uses for each availability level; the short second window on burn-rate alerts; direct server return; Cloudflare's Unimog.
- **Lesson 3:** Fielding's quoted constraint definitions; `410 Gone`; gRPC wire details; the Netflix gateway figures; the Kubernetes Gateway API; sidecar and per-node meshes; the raw SSE and WebSocket exchanges; RFC 9220; Discord's session stampede.
- **Lesson 4:** Discord's early MongoDB history and its ScyllaDB latency figures; Winand's reply to Uber; InnoDB gap and next-key locks; RocksDB universal compaction; Cassandra's Paxos transactions; Mandrill's vacuum estimate.
- **Lesson 5:** Vitess keyspaces and vindexes; the resharding command names; why Notion passed on Citus and Vitess; secondary figures from the GitHub and GitLab incidents.
- **Lesson 6:** Kleppmann's delay-sensitivity proposal; some DynamoDB, S3 and Redis settings; the `S3-FIFO` benchmark figures; the internal mechanics of the Slack, Cloudflare and Facebook incidents.
- **Lesson 7:** Resilience4j and Hystrix internals; Google's criticality level names; Route 53's failover type names; Cloudflare's detailed timeline.
- **Lesson 8:** RabbitMQ quorum queues using Raft; Google's full list of ways that microservices backfire; secondary figures from Segment, Prime Video, PagerDuty and Shopify; Kafka's `records-lag-max`.
- **Lesson 9:** V8's dictionary properties; Airbnb's `ACTION_REQUIRED`; Stripe ignoring keys on `GET` and `DELETE`; Cloudflare's four-year migration. Four claims that the originals marked as unverified were dropped.

Lesson 4 also dropped two claims that the originals marked as unverified.
