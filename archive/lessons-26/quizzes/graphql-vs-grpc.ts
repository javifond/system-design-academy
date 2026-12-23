import type { Quiz } from '../../../src/data/schemas';

export default {
  lesson: 'graphql-vs-grpc',
  q1: {
    prompt:
      'Your pricing service talks gRPC to its callers through a network load balancer that forwards connections (L4). Before a sale you scale it from 4 instances to 8. An hour later the original 4 run at 90% CPU and the new 4 are almost idle, although clients keep sending more calls. What fixes it, and what does the fix cost?',
    options: [
      {
        id: 'A',
        text: 'Balance per call, not per connection: put an L7 proxy that understands HTTP/2 in front of the service, or give clients a list of instances and let them pick one for each call. It costs a proxy hop, or smarter clients that must discover instances.',
        correct: true,
        why: 'gRPC keeps long-lived HTTP/2 connections and sends many calls over each one. An L4 balancer chooses a backend once per connection, so every call on an existing connection keeps going to an old instance. gRPC’s own design balances per call; a proxy that sees each call, or client-side balancing, spreads them across all 8 instances straight away.',
      },
      {
        id: 'B',
        text: 'Add another 8 instances so the load per instance drops.',
        correct: false,
        why: 'The new instances would be just as idle: existing connections stay pinned to the original 4. More capacity does not help when the balancer cannot send traffic to it.',
      },
      {
        id: 'C',
        text: 'Raise the maximum number of concurrent streams per HTTP/2 connection so each connection carries more calls.',
        correct: false,
        why: 'That puts even more calls on each pinned connection. It treats a limit that is not the problem and makes the imbalance worse.',
      },
      {
        id: 'D',
        text: 'Switch the service from gRPC to JSON over HTTP/1.1 so each request opens its own connection.',
        correct: false,
        why: 'It would spread load, but by throwing away typed contracts, streaming and connection reuse, and paying for new connections on every call. Fixing the balancing keeps the benefits of gRPC.',
      },
    ],
  },
  q2: {
    prompt:
      'You launch a “friends’ activity” feed on your GraphQL API. At the evening peak, database CPU climbs from 30% to 95% and the feed query’s p99 goes from 300 ms to 6 s. Your HTTP dashboard shows 99.9% `200` responses, yet users report empty sections. The database log shows thousands of identical single-row lookups of `users` by id per second, and one partner’s integration sends a query that nests `friends` five levels deep. What went wrong, and what do you fix first?',
    modelAnswer: `**What went wrong.** Three problems compound.

1. **N+1 resolver calls.** The \`friends\` resolver loads each user on its own, so a feed of 50 items with 20 friends each becomes about 1,000 single-row lookups instead of one batched query. That is the flood of identical lookups in the log.
2. **No cost limits.** Nothing stops the partner’s five-level nesting. Lists nested in lists grow the result, and the work, exponentially: one request can touch millions of rows.
3. **Errors hidden behind \`200\`.** When resolvers time out, GraphQL returns the fields it could fill plus an \`errors\` array, with a \`200\` status because \`data\` is present. The dashboard reads status codes, so it stays green while users see empty sections.

**Fix first, in this order.**

1. **Stop the bleeding:** add a depth limit (with a smaller one for nested lists) and a request timeout, and block or rate-limit the partner’s operation until they change it. This takes the database out of saturation in minutes.
2. **Batch the resolvers** with DataLoader, so each level of the query makes one call per data source: the 1,000 lookups become one.
3. **Add query cost analysis:** weight fields, estimate cost before execution and refuse expensive queries, as GitHub and Shopify do with points.
4. **Monitor the \`errors\` array and per-field latency,** and alert on them, so the next partial failure shows up on a dashboard.`,
    rubric: [
      {
        id: 'n-plus-one',
        criterion:
          'Identifies the identical lookups as N+1 resolver calls and fixes them by batching (DataLoader or equivalent)',
        points: 2,
      },
      {
        id: 'cost-limits',
        criterion:
          'Names missing depth or cost limits on the nested query, and adds a limit and a timeout as the first, fastest fix',
        points: 1,
      },
      {
        id: 'hidden-errors',
        criterion:
          'Explains why the dashboard shows `200`: partial results with an `errors` array, and monitors errors directly',
        points: 1,
      },
      {
        id: 'order',
        criterion:
          'Orders the fixes so the database is protected first and the structural fixes follow',
        points: 1,
      },
    ],
  },
  q3: {
    prompt:
      'Your company has a web app, iOS and Android apps, about 30 internal services and a public API used by partners. Everything is JSON over REST today. The architecture group proposes GraphQL for every client and gRPC between every service. As the architect, which boundaries get which style, and what must be in place before each switch?',
    modelAnswer: `**Split by boundary, not by fashion.**

- **Public partner API: keep REST**, possibly adding GraphQL later. Partners expect JSON they can try with \`curl\`, resources are cacheable at the CDN, and versioning rules already exist. If partners need GraphQL, run it as a separate API with published point limits, like GitHub’s 5,000 points an hour, because you cannot allowlist queries you have never seen.
- **Your own apps: GraphQL, or a BFF per app, owned by the app teams.** Three clients with different screens is exactly where client-shaped reads pay off: one mobile round trip per screen, with the fan-out happening on the fast internal network.
- **Between services: gRPC,** for typed contracts, generated clients, deadlines and streaming.

**Before the GraphQL switch:**
- DataLoader-style batching in every resolver that loads by id.
- Persisted queries or trusted documents for the first-party apps, so the server only runs known operations, and cacheable queries can go over \`GET\`.
- Depth and cost limits and request timeouts.
- Monitoring of the \`errors\` array and per-field latency, not just status codes.

**Before the gRPC switch:**
- A deadline on every call, propagated downstream, and a rule that services stop work when it expires.
- A retry policy: \`UNAVAILABLE\` only, with backoff and jitter, a retry throttle, and idempotency for anything that changes state.
- Per-call load balancing (an L7 proxy or client-side), because L4 balancing pins long-lived HTTP/2 connections.
- Schema rules: add fields freely, never reuse or renumber a field, reserve removed numbers, and check \`.proto\` changes for compatibility in review.

**Migrate gradually:** one screen or one service pair at a time, with the REST endpoints kept until traffic moves.`,
    rubric: [
      {
        id: 'boundaries',
        criterion:
          'Chooses per boundary: REST (or a limited public GraphQL) for partners, GraphQL or a BFF for own apps, gRPC between services, with reasons',
        points: 2,
      },
      {
        id: 'graphql-guards',
        criterion:
          'Requires batching, persisted or trusted queries and cost limits before GraphQL goes live',
        points: 1,
      },
      {
        id: 'grpc-guards',
        criterion:
          'Requires deadlines with propagation, a retry policy limited to safe cases, and per-call load balancing for gRPC',
        points: 1,
      },
      {
        id: 'evolution',
        criterion:
          'States schema evolution rules: add fields, never reuse protobuf field numbers, deprecate before removing GraphQL fields',
        points: 1,
      },
    ],
  },
} satisfies Quiz;
