import { GlossaryEntrySchema, type GlossaryEntry } from './schemas';

type Draft = Omit<GlossaryEntry, 'aliases' | 'seeAlso'> &
  Partial<Pick<GlossaryEntry, 'aliases' | 'seeAlso'>>;

const DRAFT: Draft[] = [
  {
    id: 'api',
    term: 'API',
    expansion: 'Application programming interface',
    short: 'The contract one piece of software exposes so other software can call it.',
    definition:
      'The contract a system exposes to callers: operations, inputs, outputs and errors. For web services this is usually a set of HTTP endpoints described by an OpenAPI document or a GraphQL schema.',
    lesson: 'rest-design-status-codes',
  },
  {
    id: 'cdn',
    term: 'CDN',
    expansion: 'Content delivery network',
    short: 'A fleet of edge servers that cache and serve content close to users.',
    definition:
      'A geographically distributed set of edge servers (points of presence) that terminate client connections near the user and cache responses, cutting round-trip time and offloading the origin.',
    lesson: 'caching-strategies-eviction',
  },
  {
    id: 'cpu',
    term: 'CPU',
    expansion: 'Central processing unit',
    short: 'The processor that executes program instructions.',
    definition:
      'The processor that executes instructions. CPU-bound work scales with cores and clock speed; I/O-bound work mostly waits on disks or the network.',
    lesson: 'scaling-load-balancers',
  },
  {
    id: 'dns',
    term: 'DNS',
    expansion: 'Domain Name System',
    short: 'The distributed directory that turns names like example.com into IP addresses.',
    definition:
      'A hierarchical, distributed naming system. Resolvers walk from the root to the authoritative server for a name and cache each answer for its TTL, so most lookups are served from a nearby cache.',
    lesson: 'dns',
  },
  {
    id: 'hld',
    term: 'HLD',
    expansion: 'High-level design',
    short: 'System design at the level of services, data stores and how data flows between them.',
    definition:
      'Interview and architecture work focused on components, data flow, storage choices, scaling and failure handling, rather than class-level code.',
    lesson: 'case-studies',
  },
  {
    id: 'http',
    term: 'HTTP',
    expansion: 'Hypertext Transfer Protocol',
    short: 'The request/response protocol of the web: methods, status codes, headers, bodies.',
    definition:
      'A stateless application-level request/response protocol. Its semantics (methods, status codes, headers) are shared by HTTP/1.1, HTTP/2 and HTTP/3, which differ in how messages travel on the wire.',
    lesson: 'http-https',
  },
  {
    id: 'https',
    term: 'HTTPS',
    expansion: 'HTTP over TLS',
    short: 'HTTP sent inside an encrypted, authenticated TLS connection.',
    definition:
      'HTTP carried over a TLS connection, giving confidentiality, integrity and server authentication via certificates.',
    lesson: 'http-https',
  },
  {
    id: 'ip',
    term: 'IP',
    expansion: 'Internet Protocol',
    short: 'The protocol that addresses and routes packets between hosts.',
    definition:
      'The network-layer protocol that gives hosts addresses (IPv4, IPv6) and routes packets between them, best effort, with no delivery guarantee.',
    lesson: 'client-server-request-lifecycle',
  },
  {
    id: 'json',
    term: 'JSON',
    expansion: 'JavaScript Object Notation',
    short: 'A text format for structured data: objects, arrays, strings, numbers, booleans, null.',
    definition:
      'A lightweight text serialisation format defined in RFC 8259. Human-readable and universal, but larger and slower to parse than binary formats like Protocol Buffers.',
    lesson: 'rest-design-status-codes',
  },
  {
    id: 'lld',
    term: 'LLD',
    expansion: 'Low-level design',
    short: 'Design at the level of classes, interfaces and their responsibilities.',
    definition:
      'Interview and design work on object models, interfaces, design patterns and the code-level structure of one component.',
    lesson: 'structural-design-patterns',
  },
  {
    id: 'quic',
    term: 'QUIC',
    short:
      'A UDP-based transport with built-in TLS 1.3 and independent streams; HTTP/3 runs on it.',
    definition:
      'A transport protocol (RFC 9000) that runs over UDP, integrates the TLS 1.3 handshake and multiplexes streams without head-of-line blocking between them.',
    lesson: 'http-https',
  },
  {
    id: 'rfc',
    term: 'RFC',
    expansion: 'Request for Comments',
    short: 'A numbered IETF document; the standards-track ones define internet protocols.',
    definition:
      'A document series published by the RFC Editor for the IETF. Standards-track RFCs, such as RFC 9110 for HTTP semantics, are the primary source for how internet protocols behave.',
    lesson: 'http-https',
  },
  {
    id: 'ietf',
    term: 'IETF',
    expansion: 'Internet Engineering Task Force',
    short: 'The standards body that develops internet protocols such as HTTP, TLS and QUIC.',
    definition:
      'The open standards organisation that develops and publishes internet protocol standards as RFCs.',
    lesson: 'http-https',
  },
  {
    id: 'rtt',
    term: 'RTT',
    expansion: 'Round-trip time',
    short: 'Time for a packet to reach the other side and for the reply to come back.',
    definition:
      'The time for a message to travel to a peer and for its response to return. Handshakes cost whole RTTs, so distance between client and server dominates connection setup.',
    lesson: 'latency-vs-throughput',
  },
  {
    id: 'sla',
    term: 'SLA',
    expansion: 'Service level agreement',
    short: 'A contractual availability or performance promise, usually with penalties.',
    definition:
      'An agreement with customers that a service will meet stated targets (for example 99.9% monthly availability), with consequences such as service credits if it does not.',
    lesson: 'availability-sla-math',
  },
  {
    id: 'tcp',
    term: 'TCP',
    expansion: 'Transmission Control Protocol',
    short: 'A reliable, ordered byte-stream transport; needs a handshake before data flows.',
    definition:
      'A connection-oriented transport (RFC 9293) that provides reliable, ordered delivery with flow and congestion control. A three-way handshake costs one round trip before the client can send data.',
    lesson: 'client-server-request-lifecycle',
  },
  {
    id: 'tls',
    term: 'TLS',
    expansion: 'Transport Layer Security',
    short:
      'The protocol that encrypts and authenticates a connection; TLS 1.3 needs one round trip.',
    definition:
      'A protocol that negotiates keys and authenticates the server (and optionally the client) with certificates, then encrypts traffic. TLS 1.3 (RFC 9846) completes a full handshake in one round trip.',
    lesson: 'http-https',
  },
  {
    id: 'ttl',
    term: 'TTL',
    expansion: 'Time to live',
    short: 'How long a cached answer may be reused before it must be fetched again.',
    definition:
      'A lifetime attached to cached data, such as a DNS record or HTTP response. Long TTLs cut lookups but slow down changes; short TTLs do the opposite.',
    lesson: 'dns',
  },
  {
    id: 'udp',
    term: 'UDP',
    expansion: 'User Datagram Protocol',
    short: 'A connectionless transport: no handshake, no delivery or ordering guarantees.',
    definition:
      'A minimal transport that sends independent datagrams with no connection setup, retransmission or ordering. Used by DNS queries and as the base for QUIC.',
    lesson: 'http-https',
  },
  {
    id: 'url',
    term: 'URL',
    expansion: 'Uniform Resource Locator',
    short: 'An address for a resource: scheme, host, path and query.',
    definition:
      'A string identifying a resource and how to reach it, for example https://example.com/products/42?ref=home.',
    lesson: 'client-server-request-lifecycle',
  },
  {
    id: 'connection-pool',
    term: 'Connection pool',
    short: 'A reusable set of open connections, so requests skip setup cost.',
    definition:
      'A bounded set of already-open connections (to a database or upstream service) that requests borrow and return. When every connection is busy, new requests queue or fail: pool exhaustion.',
    lesson: 'client-server-request-lifecycle',
  },
  {
    id: 'load-balancer',
    term: 'Load balancer',
    aliases: ['LB'],
    short:
      'Spreads incoming requests across a pool of servers and stops sending to unhealthy ones.',
    definition:
      'A component in front of a group of servers that picks a server for each connection or request, using health checks to skip servers that are down. Layer 4 balancers route connections; layer 7 balancers can route on request details such as the path or a header.',
    lesson: 'scaling-load-balancers',
  },
  {
    id: 'idempotency-key',
    term: 'Idempotency key',
    short:
      'A unique value chosen by the client that lets the server recognise and safely ignore a repeated request.',
    definition:
      'A unique value the client sends with a non-idempotent request (such as a payment). The server stores the outcome under that key and returns the stored result for retries instead of performing the action again.',
    lesson: 'client-server-request-lifecycle',
  },
  {
    id: 'retry-storm',
    term: 'Retry storm',
    short: 'Retries that multiply load on a struggling service and keep it from recovering.',
    definition:
      'A failure mode where clients retry failed or slow requests immediately and repeatedly, multiplying traffic on an already overloaded dependency. Prevented with timeouts, capped exponential backoff with jitter and retry budgets.',
    lesson: 'resiliency-circuit-breakers',
  },
  {
    id: 'redis',
    term: 'Redis',
    short: 'An in-memory data store often used for caches, shared sessions, counters and queues.',
    definition:
      'An in-memory key-value data store with data structures such as strings, hashes, lists and sorted sets. Keeping data in memory makes reads and writes fast; persistence to disk and replication are optional. Commonly used as a cache or a shared session store.',
    lesson: 'caching-strategies-eviction',
  },
  {
    id: 'database',
    term: 'Database',
    aliases: ['DB'],
    short: 'The durable store an application treats as the source of truth for its data.',
    definition:
      'An organised store of data plus the system that queries and updates it, usually with guarantees about durability and concurrent access. In a request path it is typically the source of truth that caches are filled from.',
    lesson: 'relational-model-indexes',
  },
  {
    id: 'rest',
    term: 'REST',
    expansion: 'Representational State Transfer',
    short:
      'An architectural style for web APIs: resources named by URLs, changed with standard methods, each request stateless.',
    definition:
      'An architectural style described by Roy Fielding in his 2000 dissertation. In practice, a REST API exposes resources at URLs, uses HTTP methods with their standard meaning (read, create, replace, delete), carries all the state a request needs in the request itself, and uses status codes to report outcomes.',
    lesson: 'rest-design-status-codes',
  },
  {
    id: 'bff',
    term: 'BFF',
    expansion: 'Backend for frontend',
    short:
      'A server-side layer built for one client, such as the web app or the mobile app, that shapes backend calls for it.',
    definition:
      'A backend owned alongside one user interface. It combines and reshapes calls to shared services into exactly the responses that client needs, so each client can change without waiting on a general-purpose API.',
    lesson: 'api-gateways-bff',
  },
  {
    id: 'sse',
    term: 'SSE',
    expansion: 'Server-sent events',
    short: 'A one-way stream of events from server to browser over a long-lived HTTP response.',
    definition:
      'A browser feature (the EventSource API) where the server keeps the HTTP response open, writing events as text. Messages flow server to client only; the browser reconnects automatically if the stream drops.',
    lesson: 'long-polling-websockets-sse',
  },
  {
    id: 'acid',
    term: 'ACID',
    expansion: 'Atomicity, consistency, isolation, durability',
    short:
      'The guarantees a database transaction gives: all or nothing, valid states, isolation from others, kept once committed.',
    definition:
      'Atomicity: a transaction applies completely or not at all. Consistency: it moves the database between states that satisfy its rules. Isolation: concurrent transactions do not see each other’s partial work (how strictly depends on the isolation level). Durability: once committed, it survives a crash.',
    lesson: 'acid-isolation-levels',
  },
  {
    id: 'lsm',
    term: 'LSM',
    expansion: 'Log-structured merge-tree',
    short:
      'A storage design that buffers writes in memory, flushes sorted files to disk and merges them in the background.',
    definition:
      'A storage engine design that turns random writes into sequential ones: writes go to an in-memory table, which is flushed to disk as an immutable sorted file; background compaction merges those files. Favours write throughput; reads may check several files.',
    lesson: 'choosing-a-database',
  },
  {
    id: 'cap',
    term: 'CAP',
    expansion: 'Consistency, availability, partition tolerance',
    short:
      'During a network partition, a replicated data store must give up either consistency or availability.',
    definition:
      'A result conjectured by Eric Brewer and proved by Gilbert and Lynch (2002): a replicated store cannot be both linearizable (consistent) and available to every request while the network is partitioned. Partitions cannot be ruled out, so the real choice is what to give up when one happens.',
    lesson: 'cap-pacelc',
  },
  {
    id: 'pacelc',
    term: 'PACELC',
    short:
      'Extends CAP: under a partition choose availability or consistency; else, choose latency or consistency.',
    definition:
      'A formulation by Daniel Abadi (2012). If there is a Partition, trade Availability against Consistency; Else, in normal operation, trade Latency against Consistency. It captures the cost of replication even when nothing is broken.',
    lesson: 'cap-pacelc',
  },
  {
    id: 'l4',
    term: 'L4',
    expansion: 'Layer 4, the transport layer',
    short:
      'The transport layer. An L4 load balancer forwards connections by address and port without reading the request.',
    definition:
      'Layer 4 of the seven-layer network model, where TCP and UDP sit. A layer 4 load balancer picks a backend per connection using addresses and ports; it is fast and protocol-agnostic but cannot route on paths, headers or cookies.',
    lesson: 'scaling-load-balancers',
  },
  {
    id: 'l7',
    term: 'L7',
    expansion: 'Layer 7, the application layer',
    short:
      'The application layer. An L7 load balancer reads each request and can route on its path, headers or cookies.',
    definition:
      'Layer 7 of the seven-layer network model, where protocols such as HTTP sit. A layer 7 load balancer terminates the connection, parses requests and routes each one on its content; it can also retry, rewrite and cache, at the cost of more work per request.',
    lesson: 'scaling-load-balancers',
  },
];

export const GLOSSARY: readonly GlossaryEntry[] = GlossaryEntrySchema.array().parse(DRAFT);

export function glossaryEntry(id: string): GlossaryEntry | undefined {
  return GLOSSARY.find((entry) => entry.id === id);
}
