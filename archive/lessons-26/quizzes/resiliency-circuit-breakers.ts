import type { Quiz } from '../../../src/data/schemas';

export default {
  lesson: 'resiliency-circuit-breakers',
  q1: {
    prompt:
      'A checkout service calls a fraud-scoring service, which normally answers in 40 ms (p99.9 about 200 ms). Sometimes the fraud service slows to 10 s for a few minutes. Checkout today uses no timeout and retries any failure three times immediately. Which change protects checkout best?',
    options: [
      {
        id: 'A',
        text: 'A timeout around the fraud service’s p99.9 (say 250 ms) inside checkout’s own budget, at most one retry with jittered backoff on transient errors, and a circuit breaker so checkout fails fast while the fraud service is down.',
        correct: true,
        why: 'The timeout stops a slow call from holding a thread; the single jittered retry covers a blip without multiplying load; the breaker stops sending calls to a service that is clearly struggling and frees checkout’s threads at once. The costs: some false timeouts (about 0.1% by design), a decision about what checkout does when fraud scoring is unavailable, and breaker settings to tune.',
      },
      {
        id: 'B',
        text: 'Raise the retries to five, so a slow period is more likely to be ridden out.',
        correct: false,
        why: 'Without a timeout each attempt can hang for 10 s, and more retries add load to a service that is already slow: the retry storm pattern. Retries help with brief, rare failures, not overload.',
      },
      {
        id: 'C',
        text: 'A 30-second timeout, so that slow but successful fraud checks still complete.',
        correct: false,
        why: 'Thirty seconds is far beyond the caller’s budget: the user or the gateway gives up first, and meanwhile each waiting request holds a thread and a connection. Choose the timeout from the dependency’s latency percentiles and the caller’s budget.',
      },
      {
        id: 'D',
        text: 'A fallback that, when the fraud service fails, scores the order with a heavier rules engine running against the orders database.',
        correct: false,
        why: 'A fallback that does more work during failure can spread it: the rules engine now loads the orders database exactly when things are already going wrong, and the path runs so rarely that its bugs show up during the outage. Amazon avoids fallbacks like this for that reason.',
      },
    ],
  },
  q2: {
    prompt:
      'A notification service calls an email provider through a circuit breaker configured with the library’s defaults: failure threshold 50%, count-based window of 100 calls, minimum 100 calls, 60 s open, 10 trial calls. It sends about 30 emails a minute. Yesterday the provider was down for 20 minutes: the breaker never opened, every request thread was stuck waiting on the provider, and the service’s other endpoints (text messages and push notifications) also failed. What happened, and what do you change?',
    modelAnswer: `**What happened.**

1. **The calls hung, so the breaker never counted them.** With no timeout (or a very long one), calls to the dead provider waited instead of failing, and a breaker records a call only when it finishes, so the failures were never recorded and it never opened. The minimum of 100 calls was not the cause: it only delays the first judgement, after start-up and after each close. With a full window and calls that fail promptly, the defaults open after 50 failures among the last 100 calls, about 100 seconds into the outage at 30 calls a minute. Slow, but not never.
2. **The same missing timeout held the threads:** each email call held a thread for as long as the provider kept the connection open.
3. **No bulkhead.** Email, text messages and push shared one thread pool, so stuck email calls used every thread and the healthy channels failed too.

**What to change.**

1. **Set a timeout** on provider calls from its latency percentiles (for example around its p99.9), so hung calls become failures quickly.
2. **Make the breaker react sooner:** a smaller count-based window, for example 10 calls with a minimum of 5, opens after 5 failures, about 10 seconds at 30 calls a minute, instead of 50 failures and about 100 seconds. Count slow calls too, so a provider that answers slowly but inside the timeout also trips it. If you choose a time-based window, keep its minimum below the calls that arrive within it, or it never opens.
3. **Bulkhead per provider:** a separate, bounded pool or concurrency limit for email, text messages and push.
4. **Queue emails instead of sending inline,** with retries using backoff and jitter, so an outage delays emails instead of failing requests.`,
    rubric: [
      {
        id: 'minimum',
        criterion:
          'Explains that hung calls are never recorded, and that the minimum of 100 calls only delays the first judgement: with a full window the defaults open after 50 failures, about 100 seconds in at 30 calls a minute',
        points: 1,
      },
      {
        id: 'timeout',
        criterion:
          'Identifies the missing or long timeout as why threads were held and calls not recorded as failures',
        points: 1,
      },
      {
        id: 'bulkhead',
        criterion:
          'Explains the spread to text messages and push as a shared pool, and fixes it with a bulkhead per provider',
        points: 2,
      },
      {
        id: 'tuning',
        criterion:
          'Tunes the breaker (a smaller count-based window to react sooner, slow calls counted, no time-based minimum above the traffic) and moves sending off the request path',
        points: 1,
      },
    ],
  },
  q3: {
    prompt:
      'You are designing how a mobile banking app’s backend calls its core banking system, which allows at most 2,000 requests a second and sometimes stalls for 30 seconds during its own failovers. The request path is: app → gateway → accounts service → core banking. Balance reads are frequent; transfers are rare and must never happen twice. Design timeouts, retries, breakers and bulkheads, and say what users see during a stall.',
    modelAnswer: `**Timeouts as a budget.** The app waits 10 s; the gateway 8 s; the accounts service 6 s; each call to core banking 2 s. Each layer gives up before its caller, so a caller can still answer.

**Retries at one layer.** Only the accounts service retries, because it knows which calls are safe: balance reads retry once with jittered exponential backoff; transfers carry an idempotency key generated by the app and stored by core banking (or by the accounts service in front of it), and are retried only with that key. The gateway and app do not retry automatically. A retry budget (for example, retries under 10% of calls, or a token bucket) caps total load on core banking.

**Breaker.** A circuit breaker on core banking calls in the accounts service, sized for its traffic, counting timeouts and slow calls as failures, so a 30-second stall opens it within seconds and calls fail fast instead of piling up. Half-open probes with a few calls; the open wait roughly matches the typical failover time.

**Bulkheads.** Separate concurrency limits for balance reads and transfers, so a flood of reads cannot starve transfers. A concurrency limit caps calls in flight, not calls a second, so size it from rate × latency (Little’s law): if core banking normally answers in about 50 ms, 2,000 a second is about 100 calls in flight, so the two limits together stay near 100 (say 80 for reads, 20 for transfers), split across the accounts service’s instances. Latency moves, so the same slots carry more calls a second when core banking is fast; add a rate limiter at 2,000 a second to hold the contract. Shed excess reads early with a clear error.

**What users see.** Balances: the last known balance with its timestamp, labelled as possibly out of date, served from a short-lived cache (a degraded answer that does less work). Transfers: an honest “we couldn’t complete this, nothing was taken” or “pending” with the transfer stored and processed when core banking returns, never a silent retry.

**Test it:** inject core banking stalls in a test environment and in production game days, and confirm the breaker opens, bulkheads hold and no transfer runs twice.`,
    rubric: [
      {
        id: 'budget',
        criterion: 'Sets a timeout at every layer, each shorter than its caller’s',
        points: 1,
      },
      {
        id: 'retries',
        criterion:
          'Retries at one layer only, with backoff, jitter and a budget, and makes transfer retries safe with idempotency keys',
        points: 2,
      },
      {
        id: 'breaker-bulkhead',
        criterion:
          'Places a breaker on core banking calls and separate bulkheads for reads and transfers, sized from rate × latency and backed by a rate limiter to stay within 2,000 a second',
        points: 1,
      },
      {
        id: 'ux',
        criterion:
          'Describes a deliberate degraded experience (stale balance with a timestamp, transfer pending or clearly failed) and tests it',
        points: 1,
      },
    ],
  },
} satisfies Quiz;
