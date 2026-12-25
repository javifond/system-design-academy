import { GLOSSARY_APPLICATION_SECURITY } from './glossary-application-security';
import { GLOSSARY_HARNESS_ENGINEERING } from './glossary-harness-engineering';
import { GLOSSARY_OBSERVABILITY } from './glossary-observability';
import { GLOSSARY_PERFORMANCE_FINOPS } from './glossary-performance-finops';
import { GLOSSARY_SECURITY_TESTING } from './glossary-security-testing';
import { GLOSSARY_TESTING_DEPLOYMENT } from './glossary-testing-deployment';
import { GLOSSARY_WEEK_3 } from './glossary-week-3';
import { GLOSSARY_WEEK_4 } from './glossary-week-4';
import { GLOSSARY_WEEK_5 } from './glossary-week-5';
import { GLOSSARY_WEEK_6 } from './glossary-week-6';
import { GlossaryEntrySchema, type GlossaryEntry } from './schemas';

export type GlossaryDraft = Omit<GlossaryEntry, 'aliases' | 'seeAlso'> &
  Partial<Pick<GlossaryEntry, 'aliases' | 'seeAlso'>>;
type Draft = GlossaryDraft;

const DRAFT: Draft[] = [
  {
    id: 'api',
    term: 'API',
    expansion: 'Application programming interface',
    short: 'The contract one piece of software exposes so other software can call it.',
    definition:
      'The contract a system exposes to callers: operations, inputs, outputs and errors. For web services this is usually a set of HTTP endpoints described by an OpenAPI document or a GraphQL schema.',
    lesson: 'apis-and-realtime',
  },
  {
    id: 'cdn',
    term: 'CDN',
    expansion: 'Content delivery network',
    short: 'A fleet of edge servers that cache and serve content close to users.',
    definition:
      'A geographically distributed set of edge servers (points of presence) that terminate client connections near the user and cache responses, cutting round-trip time and offloading the origin.',
    lesson: 'consistency-and-caching',
  },
  {
    id: 'cpu',
    term: 'CPU',
    expansion: 'Central processing unit',
    short: 'The processor that executes program instructions.',
    definition:
      'The processor that executes instructions. CPU-bound work scales with cores and clock speed; I/O-bound work mostly waits on disks or the network.',
    lesson: 'capacity-and-scaling',
  },
  {
    id: 'dns',
    term: 'DNS',
    expansion: 'Domain Name System',
    short: 'The distributed directory that turns names like example.com into IP addresses.',
    definition:
      'A hierarchical, distributed naming system. Resolvers walk from the root to the authoritative server for a name and cache each answer for its TTL, so most lookups are served from a nearby cache.',
    lesson: 'request-path',
  },
  {
    id: 'hld',
    term: 'HLD',
    expansion: 'High-level design',
    short: 'System design at the level of services, data stores and how data flows between them.',
    definition:
      'Interview and architecture work focused on components, data flow, storage choices, scaling and failure handling, rather than class-level code.',
    lesson: 'lld-and-case-studies',
  },
  {
    id: 'http',
    term: 'HTTP',
    expansion: 'Hypertext Transfer Protocol',
    short: 'The request/response protocol of the web: methods, status codes, headers, bodies.',
    definition:
      'A stateless application-level request/response protocol. Its semantics (methods, status codes, headers) are shared by HTTP/1.1, HTTP/2 and HTTP/3, which differ in how messages travel on the wire.',
    lesson: 'request-path',
  },
  {
    id: 'https',
    term: 'HTTPS',
    expansion: 'HTTP over TLS',
    short: 'HTTP sent inside an encrypted, authenticated TLS connection.',
    definition:
      'HTTP carried over a TLS connection, giving confidentiality, integrity and server authentication via certificates.',
    lesson: 'request-path',
  },
  {
    id: 'ip',
    term: 'IP',
    expansion: 'Internet Protocol',
    short: 'The protocol that addresses and routes packets between hosts.',
    definition:
      'The network-layer protocol that gives hosts addresses (IPv4, IPv6) and routes packets between them, best effort, with no delivery guarantee.',
    lesson: 'request-path',
  },
  {
    id: 'json',
    term: 'JSON',
    expansion: 'JavaScript Object Notation',
    short: 'A text format for structured data: objects, arrays, strings, numbers, booleans, null.',
    definition:
      'A lightweight text serialisation format defined in RFC 8259. Human-readable and universal, but larger and slower to parse than binary formats like Protocol Buffers.',
    lesson: 'apis-and-realtime',
  },
  {
    id: 'lld',
    term: 'LLD',
    expansion: 'Low-level design',
    short: 'Design at the level of classes, interfaces and their responsibilities.',
    definition:
      'Interview and design work on object models, interfaces, design patterns and the code-level structure of one component.',
    lesson: 'lld-and-case-studies',
  },
  {
    id: 'quic',
    term: 'QUIC',
    short:
      'A UDP-based transport with built-in TLS 1.3 and independent streams; HTTP/3 runs on it.',
    definition:
      'A transport protocol (RFC 9000) that runs over UDP, integrates the TLS 1.3 handshake and multiplexes streams without head-of-line blocking between them.',
    lesson: 'request-path',
  },
  {
    id: 'rfc',
    term: 'RFC',
    expansion: 'Request for Comments',
    short: 'A numbered IETF document; the standards-track ones define internet protocols.',
    definition:
      'A document series published by the RFC Editor for the IETF. Standards-track RFCs, such as RFC 9110 for HTTP semantics, are the primary source for how internet protocols behave.',
    lesson: 'request-path',
  },
  {
    id: 'ietf',
    term: 'IETF',
    expansion: 'Internet Engineering Task Force',
    short: 'The standards body that develops internet protocols such as HTTP, TLS and QUIC.',
    definition:
      'The open standards organisation that develops and publishes internet protocol standards as RFCs.',
    lesson: 'request-path',
  },
  {
    id: 'rtt',
    term: 'RTT',
    expansion: 'Round-trip time',
    short: 'Time for a packet to reach the other side and for the reply to come back.',
    definition:
      'The time for a message to travel to a peer and for its response to return. Handshakes cost whole RTTs, so distance between client and server dominates connection setup.',
    lesson: 'capacity-and-scaling',
  },
  {
    id: 'sla',
    term: 'SLA',
    expansion: 'Service level agreement',
    short: 'A contractual availability or performance promise, usually with penalties.',
    definition:
      'An agreement with customers that a service will meet stated targets (for example 99.9% monthly availability), with consequences such as service credits if it does not.',
    lesson: 'capacity-and-scaling',
  },
  {
    id: 'tcp',
    term: 'TCP',
    expansion: 'Transmission Control Protocol',
    short: 'A reliable, ordered byte-stream transport; needs a handshake before data flows.',
    definition:
      'A connection-oriented transport (RFC 9293) that provides reliable, ordered delivery with flow and congestion control. A three-way handshake costs one round trip before the client can send data.',
    lesson: 'request-path',
  },
  {
    id: 'tls',
    term: 'TLS',
    expansion: 'Transport Layer Security',
    short:
      'The protocol that encrypts and authenticates a connection; TLS 1.3 needs one round trip.',
    definition:
      'A protocol that negotiates keys and authenticates the server (and optionally the client) with certificates, then encrypts traffic. TLS 1.3 (RFC 9846) completes a full handshake in one round trip.',
    lesson: 'request-path',
  },
  {
    id: 'ttl',
    term: 'TTL',
    expansion: 'Time to live',
    short: 'How long a cached answer may be reused before it must be fetched again.',
    definition:
      'A lifetime attached to cached data, such as a DNS record or HTTP response. Long TTLs cut lookups but slow down changes; short TTLs do the opposite.',
    lesson: 'request-path',
  },
  {
    id: 'udp',
    term: 'UDP',
    expansion: 'User Datagram Protocol',
    short: 'A connectionless transport: no handshake, no delivery or ordering guarantees.',
    definition:
      'A minimal transport that sends independent datagrams with no connection setup, retransmission or ordering. Used by DNS queries and as the base for QUIC.',
    lesson: 'request-path',
  },
  {
    id: 'url',
    term: 'URL',
    expansion: 'Uniform Resource Locator',
    short: 'An address for a resource: scheme, host, path and query.',
    definition:
      'A string identifying a resource and how to reach it, for example https://example.com/products/42?ref=home.',
    lesson: 'request-path',
  },
  {
    id: 'connection-pool',
    term: 'Connection pool',
    short: 'A reusable set of open connections, so requests skip setup cost.',
    definition:
      'A bounded set of already-open connections (to a database or upstream service) that requests borrow and return. When every connection is busy, new requests queue or fail: pool exhaustion.',
    lesson: 'request-path',
  },
  {
    id: 'load-balancer',
    term: 'Load balancer',
    aliases: ['LB'],
    short:
      'Spreads incoming requests across a pool of servers and stops sending to unhealthy ones.',
    definition:
      'A component in front of a group of servers that picks a server for each connection or request, using health checks to skip servers that are down. Layer 4 balancers route connections; layer 7 balancers can route on request details such as the path or a header.',
    lesson: 'capacity-and-scaling',
  },
  {
    id: 'idempotency-key',
    term: 'Idempotency key',
    short:
      'A unique value chosen by the client that lets the server recognise and safely ignore a repeated request.',
    definition:
      'A unique value the client sends with a non-idempotent request (such as a payment). The server stores the outcome under that key and returns the stored result for retries instead of performing the action again.',
    lesson: 'request-path',
  },
  {
    id: 'retry-storm',
    term: 'Retry storm',
    short: 'Retries that multiply load on a struggling service and keep it from recovering.',
    definition:
      'A failure mode where clients retry failed or slow requests immediately and repeatedly, multiplying traffic on an already overloaded dependency. Prevented with timeouts, capped exponential backoff with jitter and retry budgets.',
    lesson: 'availability-and-resiliency',
  },
  {
    id: 'ca',
    term: 'CA',
    expansion: 'Certificate authority',
    aliases: ['certificate authority'],
    short:
      'An organisation trusted by browsers and operating systems to issue certificates that prove who runs a domain.',
    definition:
      'An organisation whose root certificates ship in browsers and operating systems. After checking that an applicant controls a domain, it signs a certificate binding the domain name to a public key. Publicly trusted CAs follow the CA/Browser Forum’s Baseline Requirements, which also set maximum certificate lifetimes.',
    lesson: 'request-path',
  },
  {
    id: 'sni',
    term: 'SNI',
    expansion: 'Server Name Indication',
    short:
      'A TLS extension where the client names the host it wants, so one address can serve many sites and certificates.',
    definition:
      'An extension to the TLS handshake (RFC 6066) in which the client sends the host name it is connecting to. The server uses it to choose the right certificate, which is what lets CDNs and shared hosting serve many HTTPS sites from the same addresses.',
    lesson: 'request-path',
  },
  {
    id: 'alpn',
    term: 'ALPN',
    expansion: 'Application-Layer Protocol Negotiation',
    short:
      'A TLS extension that agrees on the application protocol, such as HTTP/2, during the handshake.',
    definition:
      'An extension to the TLS handshake (RFC 7301) in which the client lists the protocols it supports and the server picks one, for example `h2` for HTTP/2. No extra round trip is needed to switch protocols.',
    lesson: 'request-path',
  },
  {
    id: 'hsts',
    term: 'HSTS',
    expansion: 'HTTP Strict Transport Security',
    short:
      'A response header telling browsers to use only HTTPS for a site for a set time, with no way past certificate errors.',
    definition:
      'A policy (RFC 6797) sent in the `Strict-Transport-Security` header over HTTPS. For `max-age` seconds the browser rewrites any HTTP request to the site to HTTPS before sending it and refuses to let users bypass certificate errors. `includeSubDomains` extends it to every subdomain.',
    lesson: 'request-path',
  },
  {
    id: 'tld',
    term: 'TLD',
    expansion: 'Top-level domain',
    short: 'The last label of a domain name, such as .com or .uk, run by its own set of servers.',
    definition:
      'The label at the right-hand end of a domain name, such as `.com`, `.org` or `.uk`. The root servers refer resolvers to each TLD’s name servers, which in turn refer them to the authoritative servers for each domain registered under it.',
    lesson: 'request-path',
  },
  {
    id: 'cname',
    term: 'CNAME',
    expansion: 'Canonical name record',
    short: 'A DNS record saying a name is an alias for another name.',
    definition:
      'A DNS record that makes one name an alias for another, the canonical name, which the resolver then looks up. A name with a `CNAME` may hold no other records, so a `CNAME` cannot sit at the zone apex, where `NS` and `SOA` records always live; providers offer alias records or CNAME flattening instead.',
    lesson: 'request-path',
  },
  {
    id: 'recursive-resolver',
    term: 'Recursive resolver',
    aliases: ['recursive resolvers'],
    short:
      'The DNS server that walks from the root to the authoritative servers for you and caches every answer.',
    definition:
      'A DNS server, run by a network, a company or a public service, that answers a client’s question in full: from its cache if it can, otherwise by following referrals from the root down to the authoritative servers. It caches answers for up to their TTL, which is why DNS changes take time to reach users.',
    lesson: 'request-path',
  },
  {
    id: 'anycast',
    term: 'Anycast',
    short:
      'Announcing one address from many sites, so each packet goes to whichever site the network routes it to.',
    definition:
      'The practice of making one service address available from several locations at once (RFC 4786). Internet routing sends each packet to one of them, usually a nearby one. Root servers, public resolvers and CDNs use it for low latency and to absorb attacks; withdrawing the route announcements takes the address offline everywhere at once.',
    lesson: 'request-path',
  },
  {
    id: 'bgp',
    term: 'BGP',
    expansion: 'Border Gateway Protocol',
    short: 'The protocol networks use to announce to each other which addresses they can reach.',
    definition:
      'The routing protocol between networks on the internet. Each network announces the address ranges it can deliver to; if those announcements are withdrawn, the rest of the internet no longer knows how to reach the addresses, even when the servers behind them are healthy.',
    lesson: 'request-path',
  },
  {
    id: 'dnssec',
    term: 'DNSSEC',
    expansion: 'DNS Security Extensions',
    short: 'Signatures on DNS records that let resolvers check an answer has not been forged.',
    definition:
      'Extensions that add cryptographic signatures to DNS records, chained from the root through each zone by `DS` records in the parent. Validating resolvers reject answers whose signatures do not check out, returning `SERVFAIL`, so a broken chain makes a domain unresolvable for them.',
    lesson: 'request-path',
  },
  {
    id: 'ddos',
    term: 'DDoS',
    expansion: 'Distributed denial of service',
    short:
      'An attack that floods a service with traffic from many machines at once to knock it offline.',
    definition:
      'An attack in which many machines, often a botnet of compromised devices, send traffic to one target until it cannot serve legitimate users. Defences include anycast to spread the load, traffic filtering and scrubbing, and enough spare capacity to absorb a surge.',
    lesson: 'request-path',
  },
  {
    id: 'sli',
    term: 'SLI',
    expansion: 'Service level indicator',
    short: 'A precisely defined measure of service, such as the share of requests that succeed.',
    definition:
      'A quantitative measure of some aspect of the service users get, defined precisely enough to compute: for example the share of valid requests that succeed, or the share answered within 300 ms. SLOs set targets for SLIs.',
    lesson: 'capacity-and-scaling',
  },
  {
    id: 'slo',
    term: 'SLO',
    expansion: 'Service level objective',
    short: 'A target for an SLI over a window, such as 99.9% of requests succeeding over 30 days.',
    definition:
      'A target value for an SLI over a time window, such as 99.9% of checkout requests succeeding over a rolling 30 days. The error budget is 100% minus the SLO. Unlike an SLA, missing an SLO has no contractual penalty; it changes the team’s priorities.',
    lesson: 'capacity-and-scaling',
  },
  {
    id: 'mtbf',
    term: 'MTBF',
    expansion: 'Mean time between failures',
    short: 'The average time a component runs between one failure and the next.',
    definition:
      'The average time between failures of a component or system. With MTTR it gives an availability estimate: MTBF ÷ (MTBF + MTTR). For distributed systems it is an average from history or a forecast, not a guarantee.',
    lesson: 'capacity-and-scaling',
  },
  {
    id: 'mttr',
    term: 'MTTR',
    expansion: 'Mean time to repair (or recover)',
    short: 'The average time from a failure to the service working again.',
    definition:
      'The average time from the start of a failure to full recovery, including noticing it, diagnosing it and fixing it. Halving MTTR improves availability as much as doubling MTBF, and is usually easier: faster detection, automated rollback, practised runbooks.',
    lesson: 'capacity-and-scaling',
  },
  {
    id: 'az',
    term: 'AZ',
    expansion: 'Availability Zone',
    aliases: ['Availability Zone', 'Availability Zones'],
    short:
      'One or more data centres in a cloud region with their own power and networking, isolated from the other zones.',
    definition:
      'A cloud provider’s failure domain inside a region: one or more data centres with independent power, cooling and networking, far enough from the other zones to avoid shared physical failures and close enough for synchronous replication. Spreading copies across zones protects against a building failing, not against a fault in a service the whole region shares.',
    lesson: 'capacity-and-scaling',
  },
  {
    id: 'sre',
    term: 'SRE',
    expansion: 'Site reliability engineering',
    short:
      'Running production systems with software engineering: objectives, error budgets, monitoring, automation.',
    definition:
      'An approach to operations that Google described in its Site Reliability Engineering book (2016): reliability targets set as service level objectives, an error budget for the unreliability you accept, monitoring of the four golden signals (latency, traffic, errors, saturation), and automation instead of manual toil. Also the job title of the engineers who do it.',
    lesson: 'capacity-and-scaling',
  },
  {
    id: 'redis',
    term: 'Redis',
    short: 'An in-memory data store often used for caches, shared sessions, counters and queues.',
    definition:
      'An in-memory key-value data store with data structures such as strings, hashes, lists and sorted sets. Keeping data in memory makes reads and writes fast; persistence to disk and replication are optional. Commonly used as a cache or a shared session store.',
    lesson: 'consistency-and-caching',
  },
  {
    id: 'database',
    term: 'Database',
    aliases: ['DB'],
    short: 'The durable store an application treats as the source of truth for its data.',
    definition:
      'An organised store of data plus the system that queries and updates it, usually with guarantees about durability and concurrent access. In a request path it is typically the source of truth that caches are filled from.',
    lesson: 'storage-and-transactions',
  },
  {
    id: 'rest',
    term: 'REST',
    expansion: 'Representational State Transfer',
    short:
      'An architectural style for web APIs: resources named by URLs, changed with standard methods, each request stateless.',
    definition:
      'An architectural style described by Roy Fielding in his 2000 dissertation. In practice, a REST API exposes resources at URLs, uses HTTP methods with their standard meaning (read, create, replace, delete), carries all the state a request needs in the request itself, and uses status codes to report outcomes.',
    lesson: 'apis-and-realtime',
  },
  {
    id: 'rpc',
    term: 'RPC',
    expansion: 'Remote procedure call',
    short:
      'Calling a function on another machine as if it were local: the API is a set of named operations.',
    definition:
      'A style of API where the client calls named operations on a server, such as `cancelOrder(id)`, rather than acting on resources with standard methods. gRPC is a modern RPC framework; JSON over HTTP `POST` to action URLs is RPC in REST clothing.',
    lesson: 'apis-and-realtime',
  },
  {
    id: 'hateoas',
    term: 'HATEOAS',
    expansion: 'Hypermedia as the engine of application state',
    short:
      'The REST constraint that clients move through an API by following links the server sends.',
    definition:
      'One of the four uniform-interface constraints in Fielding’s description of REST: responses include links to the actions and resources available next, so clients need not hard-code URLs. Few public APIs follow it fully.',
    lesson: 'apis-and-realtime',
  },
  {
    id: 'graphql',
    term: 'GraphQL',
    short:
      'A query language for APIs: the client names exactly the fields it wants and gets that shape back in one response.',
    definition:
      'A specification for querying a typed schema. Clients send a document naming the fields they need across related objects; resolvers on the server fetch each field. It suits many clients with different needs, at the cost of HTTP caching, N+1 resolver calls and query cost control, which the server must handle.',
    lesson: 'apis-and-realtime',
  },
  {
    id: 'grpc',
    term: 'gRPC',
    short:
      'An RPC framework that sends Protocol Buffers messages over HTTP/2, with generated clients, streaming and deadlines.',
    definition:
      'A remote procedure call framework, first built at Google. Services and messages are defined in `.proto` files and compiled into typed clients and servers. Calls run over HTTP/2 and can stream in either or both directions. Browsers need gRPC-Web and a proxy.',
    lesson: 'apis-and-realtime',
  },
  {
    id: 'api-gateway',
    term: 'API gateway',
    short:
      'The single entry point in front of many services: routing, authentication, rate limits and logging for every API.',
    definition:
      'A reverse proxy at the edge of a system that every client request passes through. It routes requests to services and handles shared work once: TLS termination, token checks, rate limits, request logging. Business logic and per-client aggregation belong elsewhere.',
    lesson: 'apis-and-realtime',
    seeAlso: ['bff', 'load-balancer', 'service-mesh'],
  },
  {
    id: 'service-mesh',
    term: 'service mesh',
    short:
      'Proxies beside every service that handle service-to-service traffic: mutual TLS, retries, traffic shifting and telemetry.',
    definition:
      'An infrastructure layer for traffic between services inside a system. A proxy runs next to each workload, or one per node, and a control plane configures them all, so every call gets encryption, identity, retries and metrics without code changes. Istio and Linkerd are examples.',
    lesson: 'apis-and-realtime',
  },
  {
    id: 'token-bucket',
    term: 'token bucket',
    short:
      'A rate limit where tokens drip into a bucket at a steady rate; each request takes one, and an empty bucket means wait.',
    definition:
      'A rate-limiting algorithm with two settings: the refill rate (the long-run requests per second allowed) and the bucket capacity (the largest burst allowed). Amazon API Gateway, Envoy and Stripe all use it.',
    lesson: 'apis-and-realtime',
  },
  {
    id: 'jwt',
    term: 'JWT',
    expansion: 'JSON Web Token',
    short:
      'A compact, signed token carrying claims, such as who the user is, that a server can verify without a lookup.',
    definition:
      'A token format defined in RFC 7519: a header, a set of claims and a signature, each encoded for use in URLs and headers. A gateway can verify it locally, which is fast, but a stolen token stays valid until it expires.',
    lesson: 'apis-and-realtime',
  },
  {
    id: 'oauth',
    term: 'OAuth',
    short:
      'The standard way for an app to act for a user with a limited access token, without ever seeing the user’s password.',
    definition:
      'An authorisation framework (OAuth 2.0) in which an authorisation server issues access tokens to a client application after the user agrees. Resource servers accept the token as proof of what the client may do. For browser apps, the recommended pattern keeps tokens in a BFF.',
    lesson: 'apis-and-realtime',
  },
  {
    id: 'waf',
    term: 'WAF',
    expansion: 'Web application firewall',
    short:
      'A filter in front of web applications that blocks requests matching attack patterns, such as injection attempts.',
    definition:
      'A layer, usually at the edge or in the gateway, that inspects HTTP requests against rules and blocks those that look like attacks. Its rules change often and run on every request, so a bad rule can hurt every site behind it at once.',
    lesson: 'apis-and-realtime',
  },
  {
    id: 'bff',
    term: 'BFF',
    expansion: 'Backend for frontend',
    short:
      'A server-side layer built for one client, such as the web app or the mobile app, that shapes backend calls for it.',
    definition:
      'A backend owned alongside one user interface. It combines and reshapes calls to shared services into exactly the responses that client needs, so each client can change without waiting on a general-purpose API.',
    lesson: 'apis-and-realtime',
  },
  {
    id: 'sse',
    term: 'SSE',
    expansion: 'Server-sent events',
    short: 'A one-way stream of events from server to browser over a long-lived HTTP response.',
    definition:
      'A browser feature (the EventSource API) where the server keeps the HTTP response open, writing events as text. Messages flow server to client only; the browser reconnects automatically if the stream drops.',
    lesson: 'apis-and-realtime',
  },
  {
    id: 'long-polling',
    term: 'long polling',
    short:
      'The server holds each request open until it has news or a timeout passes; the client then asks again at once.',
    definition:
      'A way to push updates over plain HTTP. Each update is a full request and response, so it works through almost any network, but headers add overhead and events that arrive close together wait for the next request. RFC 6202 suggests a 30-second timeout.',
    lesson: 'apis-and-realtime',
    seeAlso: ['sse', 'websocket'],
  },
  {
    id: 'websocket',
    term: 'WebSocket',
    short:
      'A protocol that upgrades one HTTP connection into a two-way channel of small frames, defined in RFC 6455.',
    definition:
      'After an HTTP handshake answered with `101 Switching Protocols`, client and server send text or binary frames whenever they like. It has ping and close frames, but no reconnection or resume: applications build those themselves.',
    lesson: 'apis-and-realtime',
    seeAlso: ['sse', 'long-polling'],
  },
  {
    id: 'pub-sub',
    term: 'pub/sub',
    expansion: 'Publish-subscribe',
    short:
      'Senders publish messages to a topic; every subscriber to that topic receives a copy, without either side knowing the other.',
    definition:
      'A messaging pattern that decouples producers from consumers. Real-time systems use it to fan out: the server where an event happens publishes once, and every connection server with interested clients receives it and forwards it.',
    lesson: 'apis-and-realtime',
  },
  {
    id: 'sql',
    term: 'SQL',
    expansion: 'Structured Query Language',
    short: 'The standard language for defining and querying relational databases.',
    definition:
      'A declarative language, an international standard, for defining tables and constraints and for reading and changing rows. You say what result you want; the database’s query planner decides how to get it. Every engine adds its own dialect on top of the standard.',
    lesson: 'storage-and-transactions',
  },
  {
    id: 'uuid',
    term: 'UUID',
    expansion: 'Universally unique identifier',
    short:
      'A 128-bit identifier that can be generated anywhere without coordination, with negligible risk of collision.',
    definition:
      'A 128-bit identifier, specified in RFC 9562. Random versions (v4) need no coordination between generators; time-ordered versions (v7) also sort roughly by creation time, which keeps inserts into a B-tree index close together.',
    lesson: 'storage-and-transactions',
  },
  {
    id: 'mvcc',
    term: 'MVCC',
    expansion: 'Multiversion concurrency control',
    short:
      'Keeps several versions of each row so readers see a consistent snapshot without blocking writers.',
    definition:
      'A write creates a new version of a row instead of overwriting it; each transaction reads the versions committed as of its snapshot. Readers do not block writers and writers do not block readers. Old versions are cleaned up later (vacuum in PostgreSQL, purge in InnoDB).',
    lesson: 'storage-and-transactions',
  },
  {
    id: 'aws',
    term: 'AWS',
    expansion: 'Amazon Web Services',
    short: 'Amazon’s cloud platform, home of DynamoDB and Aurora.',
    definition:
      'Amazon’s cloud computing platform. Several of its managed services, such as DynamoDB and Aurora, appear in these lessons as examples with public documentation.',
    lesson: 'storage-and-transactions',
  },
  {
    id: 'gsi',
    term: 'GSI',
    expansion: 'Global secondary index',
    short: 'A DynamoDB index with its own partition key, updated from the table asynchronously.',
    definition:
      'In DynamoDB, an index whose partition key (and optional sort key) can differ from the table’s, so you can query by another attribute. The index is updated asynchronously, so a read from it can miss a write the table has already accepted.',
    lesson: 'storage-and-transactions',
  },
  {
    id: 'wal',
    term: 'WAL',
    expansion: 'Write-ahead log',
    short:
      'An append-only log of changes, flushed before the data files change, so a crash can be replayed.',
    definition:
      'Before a database changes its data files, it appends a record of the change to a log and flushes that to durable storage. After a crash, replaying the log restores every committed change. Replicas can follow the same log to stay in step with the leader.',
    lesson: 'storage-and-transactions',
  },
  {
    id: 'ram',
    term: 'RAM',
    expansion: 'Random-access memory',
    short:
      'A machine’s main working memory: fast, limited in size, and lost when the machine stops.',
    definition:
      'The memory a process works in. Far faster than disk or network, but bounded by the machine’s size and emptied on restart, which is why a cache held in memory needs a source of truth elsewhere, and why a bigger machine eventually stops being an option.',
    lesson: 'capacity-and-scaling',
  },
  {
    id: 'vm',
    term: 'VM',
    expansion: 'Virtual machine',
    short:
      'A software-defined computer on shared physical hardware, with its own operating system.',
    definition:
      'A hypervisor divides one physical server into several isolated machines, each running its own operating system. Cloud instances are virtual machines: moving to a bigger instance type is vertical scaling; adding more instances is horizontal scaling.',
    lesson: 'capacity-and-scaling',
  },
  {
    id: 'fifo',
    term: 'FIFO',
    expansion: 'First in, first out',
    short: 'Items leave in the order they arrived: the oldest goes first.',
    definition:
      'An ordering rule. As a cache eviction policy, it evicts the entry inserted longest ago, however often it is read. For a queue, it means messages are delivered in the order they were sent.',
    lesson: 'consistency-and-caching',
  },
  {
    id: 'lru',
    term: 'LRU',
    expansion: 'Least recently used',
    short: 'An eviction policy that removes the entry that has gone unread for the longest time.',
    definition:
      'When a cache is full, evict the entry whose last access is the oldest. It keeps whatever was used recently, so it follows changes in what is popular, at the cost of tracking the order of every access.',
    lesson: 'consistency-and-caching',
  },
  {
    id: 'rto',
    term: 'RTO',
    expansion: 'Recovery time objective',
    short: 'How long a service may stay down after a disaster before the outage is unacceptable.',
    definition:
      'The business’s target for restoring service after a disruption. Together with the recovery point objective it decides which disaster-recovery strategy fits: a short RTO needs standby capacity that is already running.',
    lesson: 'availability-and-resiliency',
  },
  {
    id: 'rpo',
    term: 'RPO',
    expansion: 'Recovery point objective',
    short: 'How much recent data you can afford to lose after a disaster, measured as time.',
    definition:
      'The longest acceptable gap between the last recoverable copy of the data and the disruption. Periodic backups or asynchronous replication set a floor on it; an RPO of zero needs synchronous replication.',
    lesson: 'availability-and-resiliency',
  },
  {
    id: 'spof',
    term: 'SPOF',
    expansion: 'Single point of failure',
    short: 'One component whose failure takes the whole service down.',
    definition:
      'A part of a system with no redundancy: a lone database, a single load balancer, one region, or a shared dependency every request needs. Removing one means adding redundancy and a tested way to fail over.',
    lesson: 'availability-and-resiliency',
  },
  {
    id: 'dlq',
    term: 'DLQ',
    expansion: 'Dead-letter queue',
    short: 'Where messages go after failing too many times, so they stop blocking the rest.',
    definition:
      'A separate queue that receives messages a consumer could not process after a set number of attempts. It stops a poison message from being retried forever and gives people a place to inspect and replay failures.',
    lesson: 'services-and-events',
  },
  {
    id: 'acid',
    term: 'ACID',
    expansion: 'Atomicity, consistency, isolation, durability',
    short:
      'The guarantees a database transaction gives: all or nothing, valid states, isolation from others, kept once committed.',
    definition:
      'Atomicity: a transaction applies completely or not at all. Consistency: it moves the database between states that satisfy its rules. Isolation: concurrent transactions do not see each other’s partial work (how strictly depends on the isolation level). Durability: once committed, it survives a crash.',
    lesson: 'storage-and-transactions',
  },
  {
    id: 'lsm',
    term: 'LSM',
    expansion: 'Log-structured merge-tree',
    short:
      'A storage design that buffers writes in memory, flushes sorted files to disk and merges them in the background.',
    definition:
      'A storage engine design that turns random writes into sequential ones: writes go to an in-memory table, which is flushed to disk as an immutable sorted file; background compaction merges those files. Favours write throughput; reads may check several files.',
    lesson: 'storage-and-transactions',
  },
  {
    id: 'cap',
    term: 'CAP',
    expansion: 'Consistency, availability, partition tolerance',
    short:
      'During a network partition, a replicated data store must give up either consistency or availability.',
    definition:
      'A result conjectured by Eric Brewer and proved by Gilbert and Lynch (2002): a replicated store cannot be both linearizable (consistent) and available to every request while the network is partitioned. Partitions cannot be ruled out, so the real choice is what to give up when one happens.',
    lesson: 'consistency-and-caching',
  },
  {
    id: 'pacelc',
    term: 'PACELC',
    short:
      'Extends CAP: under a partition choose availability or consistency; else, choose latency or consistency.',
    definition:
      'A formulation by Daniel Abadi (2012). If there is a Partition, trade Availability against Consistency; Else, in normal operation, trade Latency against Consistency. It captures the cost of replication even when nothing is broken.',
    lesson: 'consistency-and-caching',
  },
  {
    id: 'l4',
    term: 'L4',
    expansion: 'Layer 4, the transport layer',
    short:
      'The transport layer. An L4 load balancer forwards connections by address and port without reading the request.',
    definition:
      'Layer 4 of the seven-layer network model, where TCP and UDP sit. A layer 4 load balancer picks a backend per connection using addresses and ports; it is fast and protocol-agnostic but cannot route on paths, headers or cookies.',
    lesson: 'capacity-and-scaling',
  },
  {
    id: 'l7',
    term: 'L7',
    expansion: 'Layer 7, the application layer',
    short:
      'The application layer. An L7 load balancer reads each request and can route on its path, headers or cookies.',
    definition:
      'Layer 7 of the seven-layer network model, where protocols such as HTTP sit. A layer 7 load balancer terminates the connection, parses requests and routes each one on its content; it can also retry, rewrite and cache, at the cost of more work per request.',
    lesson: 'capacity-and-scaling',
  },
];

export const GLOSSARY: readonly GlossaryEntry[] = GlossaryEntrySchema.array().parse([
  ...DRAFT,
  ...GLOSSARY_WEEK_3,
  ...GLOSSARY_WEEK_4,
  ...GLOSSARY_WEEK_5,
  ...GLOSSARY_WEEK_6,
  ...GLOSSARY_HARNESS_ENGINEERING,
  ...GLOSSARY_APPLICATION_SECURITY,
  ...GLOSSARY_TESTING_DEPLOYMENT,
  ...GLOSSARY_OBSERVABILITY,
  ...GLOSSARY_PERFORMANCE_FINOPS,
  ...GLOSSARY_SECURITY_TESTING,
]);

export function glossaryEntry(id: string): GlossaryEntry | undefined {
  return GLOSSARY.find((entry) => entry.id === id);
}
