import type { Flashcard } from '../../schemas';

const lesson = 'apis-and-realtime';

export default [
  {
    id: 'l7-optimise',
    lesson,
    front: 'What does GraphQL optimise for, and what does gRPC optimise for?',
    back: 'GraphQL: many different clients reading data, each naming the exact shape it needs, in one round trip. gRPC: services calling each other, with typed generated clients, compact binary messages, streaming and deadlines.',
    kind: 'trade-off',
  },
  {
    id: 'l7-n-plus-one',
    lesson,
    front: 'What is the N+1 problem in GraphQL, and how do you fix it?',
    back: 'One call fetches a list, then a resolver makes one more call per item. Fix it by batching: DataLoader collects every load in one frame of execution into a single call, and caches results for the request.',
    kind: 'concept',
  },
  {
    id: 'l7-caching',
    lesson,
    front: 'Why is GraphQL hard to cache over HTTP, and what helps?',
    back: 'One endpoint, mostly `POST`, and no URL per object for a cache to key on. Client caches key on a globally unique `id`; persisted queries send a short hash over `GET`, which a CDN can cache.',
    kind: 'concept',
  },
  {
    id: 'l7-cost',
    lesson,
    front: 'How do you stop expensive GraphQL queries?',
    back: 'Depth limits (smaller for nested lists), query cost analysis before execution, request timeouts, and trusted documents for your own apps. Public APIs price queries in points instead.',
    kind: 'concept',
  },
  {
    id: 'l7-github-limits',
    lesson,
    front: 'GitHub’s GraphQL API limits?',
    back: '5,000 points an hour per user; `first` or `last` between 1 and 100 on every connection; at most 500,000 nodes per call.',
    kind: 'number',
  },
  {
    id: 'l7-status',
    lesson,
    front: 'What HTTP status does a GraphQL response with both `data` and `errors` get?',
    back: 'A 2xx, because HTTP has no partial-success code. With `application/graphql-response+json`, requests that fail to execute get a 4xx or 5xx. So monitor the `errors` array, not only status codes.',
    kind: 'concept',
  },
  {
    id: 'l7-four-kinds',
    lesson,
    front: 'What are gRPC’s four kinds of method?',
    back: 'Unary (one request, one response), server streaming, client streaming, and bidirectional streaming.',
    kind: 'concept',
  },
  {
    id: 'l7-deadline',
    lesson,
    front: 'What deadline does a gRPC call have by default?',
    back: 'None: it can wait forever. Set one on every call and propagate the remaining time downstream. `DEADLINE_EXCEEDED` does not prove nothing happened: the work may have completed.',
    kind: 'number',
  },
  {
    id: 'l7-retry',
    lesson,
    front: 'Which gRPC failures should you retry, and how?',
    back: '`UNAVAILABLE`, with exponential backoff (gRPC adds 20% jitter) and a retry throttle, and only for idempotent calls. Hedging sends a second copy after a delay, for calls safe to run twice.',
    kind: 'concept',
  },
  {
    id: 'l7-lb',
    lesson,
    front: 'Per-connection (L4) vs per-call balancing for gRPC?',
    back: 'L4 picks a backend once per connection, and gRPC sends many calls over long-lived HTTP/2 connections, so load pins to old backends and new ones idle. Per call (an L7 proxy or client-side) spreads calls at the cost of a hop or smarter clients.',
    kind: 'trade-off',
  },
  {
    id: 'l7-grpc-web',
    lesson,
    front: 'Can a browser call a gRPC service?',
    back: 'Not directly: browsers do not expose HTTP/2 framing. gRPC-Web goes through a proxy (Envoy by default) and supports unary calls and server streaming, not client or bidirectional streaming.',
    kind: 'concept',
  },
  {
    id: 'l7-field-numbers',
    lesson,
    front: 'Which Protocol Buffers changes are safe?',
    back: 'Adding fields and removing fields. Never change or reuse a field number, reserve removed numbers, avoid changing a field’s type, and never add a required field.',
    kind: 'concept',
  },
] satisfies Flashcard[];
