import type { Flashcard } from '../../schemas';

const lesson = 'availability-and-resiliency';

export default [
  {
    id: 'l22-timeout',
    lesson,
    front: 'How does Amazon choose a timeout?',
    back: 'Every remote call gets a connection and a request timeout. Pick an acceptable rate of false timeouts (say 0.1%) and set the timeout at the matching latency percentile of the dependency (p99.9). Each layer gives up before its caller.',
    kind: 'concept',
  },
  {
    id: 'l22-retry-what',
    lesson,
    front: 'Which failures should you retry?',
    back: 'Transient ones (dropped connection, `503` after any short `Retry-After`, gRPC `UNAVAILABLE`), and only for idempotent requests or writes with an idempotency key. Never validation or authorisation errors, an explicit “overloaded; don’t retry” error, or a `Retry-After` beyond your deadline.',
    kind: 'concept',
  },
  {
    id: 'l22-243',
    lesson,
    front: 'Why retry at one layer only?',
    back: 'Retries multiply across layers: up to three attempts at each of five layers is 3⁵ = 243 times the load at the bottom. Google: retry only at the layer immediately above the one rejecting.',
    kind: 'number',
  },
  {
    id: 'l22-full-jitter',
    lesson,
    front: 'Full jitter backoff formula?',
    back: '`sleep = random_between(0, min(cap, base * 2 ** attempt))`. Plain exponential backoff without jitter was the clear loser in Brooker’s comparison: clients that failed together retry together.',
    kind: 'concept',
  },
  {
    id: 'l22-retry-budget',
    lesson,
    front: 'Google’s two retry budgets, and their effect?',
    back: 'Up to three attempts per request, and a client retries only while retries are under 10% of its requests. Under overload, the first alone allows just below 3× the requests; with both, about 1.1×.',
    kind: 'number',
  },
  {
    id: 'l22-grpc-throttle',
    lesson,
    front: 'How does gRPC throttle retries?',
    back: 'Per server: each failure takes a token, each success returns `tokenRatio`; at or below half of `maxTokens`, no retries or hedges until it recovers. The example (10, 0.1) throttles at about 10% failures to successes.',
    kind: 'concept',
  },
  {
    id: 'l22-states',
    lesson,
    front: 'Circuit breaker states?',
    back: 'Closed: calls pass, results are counted. Open: calls rejected at once. Half-open: after a wait, a few trial calls decide whether to close again or reopen.',
    kind: 'concept',
  },
  {
    id: 'l22-r4j-defaults',
    lesson,
    front: 'Resilience4j’s documented circuit breaker defaults?',
    back: '50% failure threshold; count-based window of 100 calls; minimum 100 calls before judging; 60 s open; 10 trial calls in half-open; half-open only when a call arrives. So a default breaker cannot open before 100 calls.',
    kind: 'number',
  },
  {
    id: 'l22-r4j-rules',
    lesson,
    front: 'Resilience4j: three rules at the boundaries?',
    back: 'It opens when the failure rate is equal to or above the threshold; with fewer calls than the minimum it computes no rate (9 failures of 9 do not open it); half-open decides only after all trial calls complete.',
    kind: 'concept',
  },
  {
    id: 'l22-envoy',
    lesson,
    front: 'What does Envoy mean by circuit breaking?',
    back: 'Concurrency limits per upstream cluster (connections, pending requests, requests, retries; 1,024 connections by default), not an open or half-open state. Outlier detection, which ejects failing hosts, is closer to a breaker.',
    kind: 'trade-off',
  },
  {
    id: 'l22-bulkhead',
    lesson,
    front: 'What is a bulkhead?',
    back: 'A separate, bounded pool (threads, connections or concurrent calls) per dependency, so one slow dependency cannot use up the resources every other request needs. Named after a ship’s watertight compartments.',
    kind: 'concept',
  },
  {
    id: 'l22-fallback',
    lesson,
    front: 'Why does Amazon almost never use fallbacks?',
    back: 'They are hard to test, can fail themselves, hide latent bugs for months, and often widen an outage: a shipping-speed fallback to the database once took down the whole site. A degraded answer that does less work, tested regularly, is the safer kind.',
    kind: 'trade-off',
  },
  {
    id: 'l22-metastable',
    lesson,
    front: 'What is a metastable failure?',
    back: 'A bad state that persists after its trigger is gone, held there by a sustaining effect, usually retries. Example: a 10 s blip pushes a database past capacity, and doubled traffic from retries keeps it there.',
    kind: 'concept',
  },
] satisfies Flashcard[];
