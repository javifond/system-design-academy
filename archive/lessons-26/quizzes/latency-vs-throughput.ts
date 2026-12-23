import type { Quiz } from '../../../src/data/schemas';

export default {
  lesson: 'latency-vs-throughput',
  q1: {
    prompt:
      'A product page reads from 40 cache replicas in parallel and waits for all of them. To cut its tail latency you add hedged requests: if a replica has not answered within its 95th-percentile time, the same read goes to another replica and the first answer wins. What is the main trade-off?',
    options: [
      {
        id: 'A',
        text: 'A much shorter tail for a small amount of extra load, since only the slowest few per cent of calls get a second copy; and it is only safe for requests that can be sent twice.',
        correct: true,
        why: 'Waiting until the 95th percentile before sending the second copy means only about 5% of calls are duplicated, which in Google’s experience limits the extra load to about 5% while cutting the tail substantially. Because the same request may run twice, it suits reads and idempotent writes, not anything that charges or sends twice.',
      },
      {
        id: 'B',
        text: 'Twice the load on the replicas, because every read is sent to two of them.',
        correct: false,
        why: 'That describes sending every request twice from the start. Hedging waits first, so the duplicate is sent only for the slow few. Tied requests also go to two servers at once, but cancel the copy that has not started.',
      },
      {
        id: 'C',
        text: 'Lower median latency, but no change to the 99th percentile.',
        correct: false,
        why: 'The other way round. The median call answers before the hedge delay, so it is unchanged; the gain is in the tail, which is exactly what a fan-out page waits on.',
      },
      {
        id: 'D',
        text: 'No more need for timeouts, because a second replica always answers.',
        correct: false,
        why: 'Both replicas can be slow or down. You still need a deadline for the whole call and a plan for when it passes.',
      },
    ],
  },
  q2: {
    prompt:
      'Your orders service handles a steady 1,500 requests per second. Each request calls a pricing service, usually in 40 ms, using a client pool of 100 connections. This afternoon pricing slowed to about 500 ms. Your service now returns errors saying it timed out waiting for a connection from the pool, its CPU has dropped to 20%, and the autoscaler has started removing instances. What is happening, and what do you do first?',
    modelAnswer: `**What is happening.** Little's Law: connections in use = arrival rate × time each is held. At 40 ms that was 1,500 × 0.04 = 60, inside the pool of 100. At 500 ms it is 1,500 × 0.5 = 750. The pool can serve at most 100 ÷ 0.5 = 200 requests per second, so the rest queue for a connection and time out. The service is not busy computing, it is waiting, so CPU falls, and an autoscaler that scales on CPU reads that as spare capacity and removes instances, which makes it worse.

**First: stop the damage at the boundary.**
- Fail fast on pricing: a short timeout and a circuit breaker (or a fallback such as cached prices, if the business accepts it), so requests stop holding connections for 500 ms.
- Stop the autoscaler scaling in while the incident lasts, or switch it to a signal that reflects the problem, such as in-flight requests or latency.
- Do not just raise the pool to 750: that sends more concurrent load to a pricing service that is already slow, and can tip it over.
- Make sure clients are not retrying immediately, which multiplies the load on both services.

**Then fix the cause** with the pricing team, and afterwards size pools and alerts from Little's Law with a margin for a slow dependency, and scale on latency or concurrency as well as CPU.`,
    rubric: [
      {
        id: 'littles-law',
        criterion:
          'Uses Little’s Law: in-flight requests grow with latency (about 750 needed vs a pool of 100)',
        points: 2,
      },
      {
        id: 'cpu-misleads',
        criterion: 'Explains why CPU fell and why scaling in on CPU makes it worse',
        points: 2,
      },
      {
        id: 'fail-fast-first',
        criterion:
          'First action limits time spent on pricing: timeout, circuit breaker or fallback',
        points: 2,
      },
      {
        id: 'not-bigger-pool',
        criterion: 'Warns that simply enlarging the pool pushes more load onto the slow dependency',
        points: 1,
      },
      {
        id: 'retries',
        criterion: 'Checks that retries are not amplifying the load',
        points: 1,
      },
    ],
  },
  q3: {
    prompt:
      'Product asks for a commitment: “checkout responds within 300 ms for 99% of requests, at a peak of 2,000 requests per second”. Checkout calls inventory, fraud scoring and a payment provider whose own 99th percentile is 250 ms. How do you budget the latency, size the service, and show before launch that you meet the target?',
    modelAnswer: `**Budget the critical path.** Draw the call graph and give each step a share of 300 ms at the 99th percentile. The payment provider alone takes 250 ms at p99, so everything else on the same path has about 50 ms. Run independent calls (inventory and fraud) in parallel, before or alongside payment, so they are not added to it. If the numbers do not fit, say so now: either the target becomes p99 under 400 ms, or payment moves off the synchronous path (accept the order, confirm payment asynchronously), which is a product decision.

**Size with Little's Law.** At 2,000 requests per second and up to 0.3 s each, about 600 requests are in flight; plan for more, because latency rises under load and during incidents. Size threads, connection pools to each dependency and memory from that, and set a utilisation target well below 100% for whatever saturates first.

**Protect the tail.** Timeouts on each call below its budget; hedged requests for reads such as inventory lookups; no hedging or blind retries on payment, only retries with an idempotency key.

**Prove it.** Load test at a fixed arrival rate of 2,000 per second and above, measuring latency from when each request should have been sent, so coordinated omission does not hide stalls. Record histograms, check p99 per minute, not the run's average, and include a run where a dependency slows down. In production, alert on p99 over short windows and on saturation.`,
    rubric: [
      {
        id: 'budget',
        criterion:
          'Builds a per-call latency budget and notices payment leaves little room; parallelises independent calls',
        points: 2,
      },
      {
        id: 'concurrency',
        criterion: 'Sizes concurrency with Little’s Law (about 600 in flight) plus headroom',
        points: 2,
      },
      {
        id: 'measurement',
        criterion:
          'Load tests at a fixed rate, avoids coordinated omission, and judges on p99 from histograms',
        points: 2,
      },
      {
        id: 'tail-tactics',
        criterion: 'Uses timeouts and hedging only where safe; no blind retries on payment',
        points: 1,
      },
      {
        id: 'push-back',
        criterion:
          'Says when the target does not fit and offers options (looser target or async payment)',
        points: 1,
      },
    ],
  },
} satisfies Quiz;
