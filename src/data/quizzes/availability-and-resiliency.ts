import type { Quiz } from '../schemas';

export default {
  lesson: 'availability-and-resiliency',
  q1: {
    prompt:
      'A product API runs in three zones, each at 60% of its tested load. Its pages include recommendations from another team’s service, which normally answers in 80 ms. Today that service answers in 12 s. Within minutes every product page fails, in all three zones, although CPU is low everywhere. There is no timeout on the call. Which change would have prevented this outage?',
    options: [
      {
        id: 'A',
        text: 'Add a fourth zone and run every zone at 45%, so that losing capacity in one place leaves plenty of room in the others.',
        correct: false,
        why: 'Static stability protects against losing a zone. Here no zone was lost and CPU was idle: threads were stuck waiting. A new zone would fill with waiting threads just as the others did.',
      },
      {
        id: 'B',
        text: 'Make each server’s load balancer health check call the recommendations service, so that servers which cannot reach it are taken out of rotation.',
        correct: false,
        why: 'Every server shares that dependency, so they would all fail the check together. Unless the balancer fails open, it removes the whole fleet and turns a missing panel into a full outage.',
      },
      {
        id: 'C',
        text: 'Give the call a timeout near its p99.9 and its own small pool, and render the page without recommendations when it fails.',
        correct: true,
        why: 'The timeout turns a hang into a quick failure, the pool stops one dependency from taking every thread, and the page without the panel is a degraded answer that does less work. A breaker would then skip even that short wait, but it needs the timeout to see the hung calls at all.',
      },
      {
        id: 'D',
        text: 'Retry the recommendations call up to three times, with exponential backoff and full jitter.',
        correct: false,
        why: 'Backoff and jitter make retries polite, but these calls do not fail: they hang. Without a timeout there is nothing to retry, and with one, extra attempts hold the threads longer and add load to a service that is already slow.',
      },
    ],
  },
  q2: {
    prompt:
      'At 10:00 your primary Region loses its network. DNS health checks move the name to a warm standby that runs at 30% of peak capacity. By 10:04 the standby is at 100% CPU, and its autoscaler’s calls to launch servers are timing out. At 10:20 the primary is healthy again and you send half the traffic back, but now both Regions fail. Requests arriving are 2.6 times the normal rate, with no more users than usual. The app, the gateway and the services each try up to three times, with no jitter. Why does it stay down after the network is fixed, what do you do right now, and what do you change afterwards?',
    modelAnswer: `**Why it stays down.** The network loss was only the trigger. The system is now in a **metastable** state, and retries sustain it: requests time out, each timeout creates more requests, and the extra requests cause more timeouts. The 2.6 times normal rate with no more users is the evidence. Three attempts at each of three layers could reach 3³ = 27 times at the bottom. Without jitter, clients that failed together also return together.

**Why the failover failed first.** The standby had 30% of peak capacity, so taking the full load depended on launching servers. That is a control plane operation, in the middle of a regional event. The recovery plan needed the thing least likely to work.

**Right now, in order.**

1. **Cut the load below what the two Regions can serve.** Rate-limit or shed at the edge, least important traffic first. Healthy servers alone will not end this.
2. **Remove the sustaining effect.** Turn off retries in the gateway and the services, by configuration.
3. **Admit traffic gradually** as the latency of *successful* requests returns to normal. Do not open the gates at once, or the waiting clients arrive as a herd.
4. Only then move the remaining traffic back, in steps.

**Afterwards.**

- **Retries:** one layer only, with exponential backoff, full jitter and a budget (for example, retries under 10% of requests). Timeouts shrink at each layer.
- **Capacity:** hold enough in the standby to serve the critical traffic without launching anything, or run both Regions active with real headroom. If you still rely on scaling up, agree which traffic is shed until it finishes, and include that time in the RTO.
- **Shedding in every service**, with priorities, so that an overloaded server still completes the work it accepts.
- **Rehearse** the whole failover at real load, including the return. Alert on the ratio of retries to first attempts.

**In the review,** record both the trigger (the network) and the root cause (unbounded retries and a standby that could not carry the load).`,
    rubric: [
      {
        id: 'metastable',
        criterion:
          'Explains that retries keep the system overloaded after the trigger has gone, and uses the 2.6× rate with unchanged users as evidence.',
        points: 2,
      },
      {
        id: 'standby',
        criterion:
          'Sees that the standby lacked capacity, and that scaling it relied on the control plane during the event.',
        points: 2,
      },
      {
        id: 'cut-load',
        criterion:
          'Cuts load first (shedding, rate limits, retries off) and then readmits traffic gradually, instead of only adding servers.',
        points: 2,
      },
      {
        id: 'retry-policy',
        criterion: 'Fixes retries: one layer, backoff with jitter, and a budget.',
        points: 1,
      },
      {
        id: 'prevent',
        criterion:
          'Holds capacity in advance or plans what to shed, and rehearses failover and return at real load.',
        points: 1,
      },
    ],
  },
  q3: {
    prompt:
      'You run a prescriptions API used by 4,000 pharmacies, today in one Region across three zones. Every prescription needs an eligibility check from an insurer’s system that allows 500 requests a second, normally answers in 100 ms, and sometimes stalls for ten minutes. Last quarter one pharmacy chain’s malformed requests crashed servers and took everyone down. The business wants an RTO of 30 minutes and an RPO of 1 minute for losing the Region, and a prescription must never be dispensed twice. Design for all of this. Say what a pharmacist sees during a stall, and what your design costs.',
    modelAnswer: `**Losing a zone.** Run in three zones, each at about two-thirds of its tested load, so losing one needs no new servers. Route on local health checks, and fail open.

**Losing the Region.** An RPO of 1 minute rules out backup and restore; use continuous replication, with an alert when lag approaches a minute. An RTO of 30 minutes fits a **warm standby**: it can serve at once at reduced capacity. Pilot light might fit, but it must start servers through the control plane during a regional event, which eats into the 30 minutes. Active/active would beat the objective at a higher cost, and would need two places to accept writes. Move traffic with a DNS record whose TTL is 60 seconds or less, and expect stragglers. Fence the old primary before promoting (Lesson 5). Keep point-in-time backups, since replication copies mistakes.

**One chain must not take everyone down.** Split pharmacies into cells, say 10, each with its own servers and data, behind a thin router keyed by chain or pharmacy. A poison request then reaches about 10% of pharmacies. Deploy one cell at a time. Validate input at the edge, and rate-limit per chain.

**The insurer call.**

- **Timeout** from its latency percentiles, inside the caller’s budget.
- **Retry** at most once, at this layer only, with jitter and a budget.
- **Breaker** that counts slow calls and timeouts, so a stall makes calls fail fast.
- **Bulkhead** sized as rate × latency: 500 a second × 0.1 s = 50 calls in flight, shared among all cells. A bulkhead limits concurrency, not rate, so add a rate limiter at 500 a second. The insurer’s limit is a dependency that all cells share, so give each cell a quota, or one busy cell starves the rest.

**During a stall** the pharmacist sees “eligibility pending”, not a spinner or an error. The prescription is stored and checked when the insurer returns, and the queue drains at a controlled rate so that it does not cause a herd. Whether to dispense before the answer is a business and legal decision: ask, and do not hide it in a fallback.

**Never twice.** Each dispense carries an idempotency key under a unique constraint, in the same transaction as the record. Asynchronous replication can lose up to a minute of records in a failover, so after one, reconcile recent dispenses with the pharmacies before accepting retries for that window. Or pay for synchronous replication of that one table.

**Test it:** inject insurer stalls longer than ten minutes, take a whole zone away, and fail over to the second Region on a schedule.

**The costs.** A third of zone capacity idle; a second Region always running; a router that must be simple and very available; monitoring and deploys per cell; harder cross-cell reports; and pharmacists who sometimes wait.`,
    rubric: [
      {
        id: 'dr-tier',
        criterion:
          'Picks a recovery strategy that meets RTO and RPO, and says why the cheaper and dearer neighbours do not fit.',
        points: 2,
      },
      {
        id: 'blast-radius',
        criterion:
          'Contains one chain or one deploy with cells or shuffle sharding, and survives a zone with capacity already in place.',
        points: 2,
      },
      {
        id: 'dependency',
        criterion:
          'Protects the insurer call with a timeout, limited retries, a breaker, and a bulkhead sized from rate × latency plus a rate limit.',
        points: 2,
      },
      {
        id: 'degraded',
        criterion:
          'Defines a deliberate, honest state during a stall that does less work, and drains the backlog at a controlled rate.',
        points: 1,
      },
      {
        id: 'once',
        criterion:
          'Prevents double dispensing with an idempotency key, and notices that asynchronous failover can lose recent records.',
        points: 1,
      },
      {
        id: 'costs',
        criterion: 'Names real costs and a plan to test the failure paths.',
        points: 1,
      },
    ],
  },
} satisfies Quiz;
