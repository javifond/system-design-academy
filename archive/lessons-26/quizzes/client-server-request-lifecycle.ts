import type { Quiz } from '../../../src/data/schemas';

export default {
  lesson: 'client-server-request-lifecycle',
  q1: {
    prompt:
      'Your team moves user sessions from each app server’s memory into a shared Redis cluster. What is the main trade-off?',
    options: [
      {
        id: 'A',
        text: 'Lower latency, but harder to scale.',
        correct: false,
        why: 'Both halves are backwards. Reading the session now needs a network hop, so latency goes up slightly, and scaling gets easier because any server can handle any request.',
      },
      {
        id: 'B',
        text: 'Easier scaling and failover, at the cost of an extra network hop and a new critical dependency.',
        correct: true,
        why: 'The app tier becomes stateless: you can add, remove or lose servers without logging users out, and the load balancer no longer needs sticky sessions. In exchange every request pays a round trip to Redis, and Redis itself must now be replicated and monitored, because if it goes down nobody is logged in.',
      },
      {
        id: 'C',
        text: 'You no longer need a load balancer.',
        correct: false,
        why: 'You still need a load balancer to spread traffic. What you drop is the need for sticky sessions (session affinity).',
      },
      {
        id: 'D',
        text: 'Better security, because clients no longer send an identifier.',
        correct: false,
        why: 'Clients still send a session identifier, usually a cookie; the server just looks it up in Redis instead of local memory. Session security still depends on cookie flags, token entropy and HTTPS.',
      },
    ],
  },
  q2: {
    prompt:
      'During a big match, your wallet API slows from 200 ms to 8 s. The mobile client times out at 5 s and immediately retries up to 3 times. Traffic quadruples, and some players are debited twice. What went wrong, and what do you fix first?',
    modelAnswer: `**What went wrong.** Under match-day load the wallet API slowed to 8 s, past the client's 5 s timeout, so every call now timed out on the client while the server kept working on it. Each timeout fired up to 3 immediate retries, so one tap became up to 4 requests. That is the quadrupled traffic, and it arrived exactly when the API was already overloaded, which kept it slow: a retry storm.

The double debits have the same root. The first debit often succeeded after the client had given up, and the retry looked like a brand-new debit because nothing tied the two requests together. Retrying a non-idempotent request without protection turns "I don't know what happened" into "it happened twice".

**What to fix first.**

1. **Stop the amplification.** Replace immediate retries with exponential backoff and jitter, cap the attempts, retry at one layer only, and let the API shed load quickly (a fast 503) rather than answer slowly.
2. **Make debits idempotent.** The client sends an \`Idempotency-Key\` per debit attempt and reuses it on every retry. The API stores the key with the result in the same transaction as the debit, and replays the stored result when the key repeats.
3. **Then fix the slowness and capacity.** Find what made the API slow (connection pool exhaustion or a hot database query are common), scale or cache, and set the client timeout from the API's measured latency.
4. **Clean up.** Reconcile and refund the double debits, tell affected players, and alert on retry rate and duplicate debits from now on.`,
    rubric: [
      {
        id: 'retry-storm',
        criterion:
          'Names the retry storm: immediate retries turn one request into up to four and keep the overloaded API slow.',
        points: 2,
      },
      {
        id: 'lost-response',
        criterion:
          'Explains the double debit: the first debit succeeded after the client timed out, and the retry was not tied to it.',
        points: 2,
      },
      {
        id: 'idempotency',
        criterion:
          'Proposes idempotency keys on debits, stored with the result and replayed on retry.',
        points: 2,
      },
      {
        id: 'backoff',
        criterion:
          'Replaces immediate retries with backoff and jitter, capped attempts or a retry limit.',
        points: 1,
      },
      {
        id: 'order',
        criterion:
          'Stops amplification and duplicate debits before adding capacity, and reconciles affected players.',
        points: 1,
      },
    ],
  },
  q3: {
    prompt:
      'Your users are in Europe and Latin America, but you run one region in Ireland. The product page is mostly static, with a price and stock level that change. How do you cut latency, what do you not cache, and why?',
    modelAnswer: `**Where the latency comes from.** A user in Latin America pays a long round trip to Ireland, and a new HTTPS connection pays several of them (the TCP and TLS handshakes, then the request itself) before the first byte of the page arrives. DNS is usually answered by a resolver nearby, so it adds less. Cutting distance matters more than faster server code.

**What to serve from close to users.** Put a CDN in front of the site. Serve the static shell (page layout, scripts, stylesheets, images, fonts) from edge locations with long cache lifetimes; fingerprinted file names make that safe to update. Users then connect to a nearby edge, so the handshakes and the static bytes are fast.

**What not to cache, or only briefly.** Price and stock change and drive money: a stale price means honouring the wrong price or rejecting orders, and stale stock means overselling. Fetch them from the origin with \`Cache-Control: no-store\` or \`private\`, or allow at most a few seconds of shared caching with \`stale-while-revalidate\` where a slightly old value is acceptable, such as an "in stock" badge. Always re-check price and stock on the server at checkout.

**If the dynamic call is still too slow.** Add a read replica or a regional API in Latin America for read-heavy data, accepting replication lag (Lesson 14) and more to operate. Writes such as orders can stay in Ireland at first.`,
    rubric: [
      {
        id: 'cdn-static',
        criterion:
          'Serves the static shell and assets from a CDN close to users, with long cache lifetimes.',
        points: 2,
      },
      {
        id: 'no-cache-dynamic',
        criterion:
          'Keeps price and stock out of long-lived shared caches (no-store, private or a very short TTL) and re-checks them at checkout.',
        points: 2,
      },
      {
        id: 'why-distance',
        criterion:
          'Explains why distance dominates: each round trip is long, and a new connection pays several.',
        points: 1,
      },
      {
        id: 'why-staleness',
        criterion: 'Names the business cost of stale price or stock: wrong prices or overselling.',
        points: 1,
      },
      {
        id: 'next-step',
        criterion:
          'Names a next step with its trade-off, such as a regional read replica or API and its replication lag.',
        points: 1,
      },
    ],
  },
} satisfies Quiz;
