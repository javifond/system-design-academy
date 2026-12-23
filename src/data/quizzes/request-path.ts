import type { Quiz } from '../schemas';

export default {
  lesson: 'request-path',
  q1: {
    prompt:
      'Your product page is served from one region. Users on another continent wait about 1.2 s for a first visit, and server time is 60 ms. You can ship one change this sprint. Which cuts the first visit most?',
    options: [
      {
        id: 'A',
        text: 'Rewrite the slowest database query, to halve server time.',
        correct: false,
        why: 'That saves 30 ms of 1,200. Server time is worth fixing when it is a large share of the wait; here distance and connection setup are nearly all of it.',
      },
      {
        id: 'B',
        text: 'Put a CDN in front, so TCP and TLS finish at a nearby edge and the cacheable parts are served there.',
        correct: true,
        why: 'A new connection pays a round trip for TCP, one for TLS 1.3 and one for the request, all across an ocean. Ending the handshakes nearby makes those round trips short, and cacheable content never crosses the ocean at all. Uncacheable requests still travel to the origin, but over connections the edge can keep open.',
      },
      {
        id: 'C',
        text: 'Serve every response with `Cache-Control: no-cache`, so that browsers can reuse them.',
        correct: false,
        why: '`no-cache` allows storing but forces a check with the server before every reuse, so each reuse still costs a round trip. It also does nothing for a first visit, when the browser has nothing stored.',
      },
      {
        id: 'D',
        text: 'Move from HTTP/2 to HTTP/1.1, so one lost packet cannot stall every stream.',
        correct: false,
        why: 'HTTP/1.1 opens several connections, each with its own handshakes, and returns one response at a time on each. If packet loss were the problem, HTTP/3 would be the fix, and it also shortens the handshake.',
      },
    ],
  },
  q2: {
    prompt:
      'At 14:00 you ship a CDN rule, “cache everything for 60 seconds”, to survive a sale. At 14:10 customers report seeing other people’s names and baskets. At 14:15 a colleague proposes adding `Vary: Cookie` and moving on. What went wrong, is the proposal enough, and what do you do, in what order?',
    modelAnswer: `**What went wrong.** The basket and account pages depend on a session cookie, but a cache key is only the method and URL by default. The rule overrode the origin’s \`Cache-Control: private\`, so the CDN stored the first visitor’s \`/basket\` and served it to everyone who asked for that URL in the next 60 seconds. Nothing was hacked and nothing was down: a shared cache was told to keep a private response.

**Is \`Vary: Cookie\` enough?** No. It puts the cookie in the cache key, so each visitor gets their own entry. The hit rate collapses, even for product pages that are the same for everyone, and the sale loses the protection it needed. Private data also still sits in a shared cache, one mistake away from the next leak, and copies already stored stay there until they expire or are purged.

**What to do, in order.**

1. **Stop the leak.** Remove the rule and purge the CDN. Accept slower pages while you do it.
2. **Classify routes.** Public (product pages), private (basket, account), sensitive (payment).
3. **Let the origin decide.** Public routes get \`max-age\` or \`s-maxage\` with \`stale-while-revalidate\`; private routes get \`private\`; sensitive ones get \`no-store\`. Configure the CDN to honour those headers.
4. **Split the page.** Serve a public shell from the CDN and fetch the name and basket count from a \`private\` endpoint. This is what survives the sale.
5. **Handle the incident.** Work out whose pages were shown to others, and tell them. Treat it as a data breach, not a display bug.
6. **Test for it.** Automatically check that two signed-in test users never receive each other’s responses through the CDN.`,
    rubric: [
      {
        id: 'cause',
        criterion:
          'Explains the leak: the rule overrode `private`, and the cache key (method and URL) does not include the user.',
        points: 2,
      },
      {
        id: 'vary',
        criterion:
          'Rejects `Vary: Cookie`: one entry per user ruins the hit rate, and private data stays in a shared cache.',
        points: 2,
      },
      {
        id: 'stop-first',
        criterion: 'Removes the rule and purges the CDN before any redesign.',
        points: 1,
      },
      {
        id: 'classify',
        criterion:
          'Classifies routes, sets headers at the origin, and splits the page into a public shell and private data.',
        points: 2,
      },
      {
        id: 'incident',
        criterion: 'Treats it as a data exposure: finds and tells the affected users.',
        points: 1,
      },
    ],
  },
  q3: {
    prompt:
      'You must move a payments API, `api.example.com`, from Region A to Region B with no lost and no duplicated payments. Clients are mobile apps and partner servers you do not control. The `A` record’s TTL is one day. Design the move, say how you would roll it back, and name the trade-off you accept.',
    modelAnswer: `**Assumptions to state.** Some clients will hold the old address past its TTL. Some requests will be retried without us knowing. Both regions will receive traffic at the same time for days.

**Before the move.**

1. Lower the TTL to 60 to 300 seconds, then wait at least one full day: caches that already hold the record keep the old TTL.
2. Make writes safe to repeat. Each payment carries an \`Idempotency-Key\`. The service stores the key with the outcome, in the same transaction as the payment record and under a unique constraint, and replays the outcome when the key returns.
3. Give both regions **one source of truth** for payments and keys. The simplest is that Region A becomes a proxy to Region B at cutover, so only one database takes writes. With two independent databases, a retry that lands in the other region charges again.
4. Test Region B with synthetic payments and a small weighted share of DNS traffic.

**The cutover.** Move the write path first, then change the record. Keep Region A’s address answering and forwarding to Region B. Check from public resolvers in several places, not only the authoritative server.

**After.** Watch traffic on the old address. Contact partners whose traffic does not drain; long-running processes and some Java runtimes keep an address until restarted. Switch off when the traffic reaches zero, and drain requests in flight before stopping any server. Then raise the TTL again.

**Rollback.** The short TTL lets most clients return within minutes, and Region A’s address never stopped working. Rolling back the *data* is harder: once Region B accepts writes, Region A must have received them before it can take over, so keep replicating back to A until you are confident.

**The trade-off.** The overlap costs money, an extra hop for stragglers and days of running two regions, in exchange for not losing or duplicating payments. A quicker alternative is a stable anycast or load-balancer address in front of both regions, which removes DNS from the next move but adds a component that everything depends on.`,
    rubric: [
      {
        id: 'ttl-first',
        criterion:
          'Lowers the TTL at least one old TTL (a day) before the change, and explains why waiting matters.',
        points: 2,
      },
      {
        id: 'overlap',
        criterion:
          'Keeps the old address working, and switches it off on observed traffic rather than on the TTL.',
        points: 2,
      },
      {
        id: 'idempotency',
        criterion:
          'Makes payments safe to retry with idempotency keys stored together with the outcome.',
        points: 2,
      },
      {
        id: 'one-truth',
        criterion:
          'Sees that both regions must share one key and payment store (or one writer), or retries can charge twice.',
        points: 2,
      },
      {
        id: 'rollback',
        criterion:
          'Gives a rollback plan that covers data written in the new region, not only the DNS record.',
        points: 1,
      },
      {
        id: 'trade-off',
        criterion:
          'Names the accepted cost: running and paying for both regions during the overlap.',
        points: 1,
      },
    ],
  },
} satisfies Quiz;
