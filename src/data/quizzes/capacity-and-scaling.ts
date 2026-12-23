import type { Quiz } from '../schemas';

export default {
  lesson: 'capacity-and-scaling',
  q1: {
    prompt:
      'An API peaks at 3,000 requests per second, and each request takes 100 ms. Load tests show that one server comfortably handles 50 requests at once. Traffic is spread evenly over three availability zones, and the API must still carry the peak when one zone is lost. How many servers do you run at peak?',
    options: [
      {
        id: 'A',
        text: '6 servers, two in each zone, because 3,000 × 0.1 = 300 requests in flight and 300 ÷ 50 = 6.',
        correct: false,
        why: 'The arithmetic is right for a day when nothing fails. Lose a zone and four servers must hold 300 requests: 75 each, half as much again as they handle comfortably. Queues grow and latency climbs just when you can least afford it.',
      },
      {
        id: 'B',
        text: '7 servers: the 6 that the load needs, plus one spare for a failure or a deploy.',
        correct: false,
        why: 'One spare covers one server, not a zone. Whichever zone goes takes two or three servers with it, which leaves four or five for work that needs six.',
      },
      {
        id: 'C',
        text: '9 servers, three in each zone.',
        correct: true,
        why: 'Little’s Law gives 3,000 × 0.1 = 300 in flight, so 6 servers’ worth of work. The two zones that survive must hold all of it, so each zone needs 3. The spare third is the price of surviving a zone. It is still a best case: latency tends to rise during a failure, and that raises the number in flight.',
      },
      {
        id: 'D',
        text: '18 servers, six in each zone, so that any single zone can carry the whole peak alone.',
        correct: false,
        why: 'This survives the loss of two zones, which nobody asked for, at twice the price. Match the redundancy to the failure you have promised to survive.',
      },
    ],
  },
  q2: {
    prompt:
      'A mobile app talks to your API over long-lived gRPC connections through an L4 load balancer. The API has a 99.9% success SLO over 30 days. At the evening peak the autoscaler (target 60% CPU) went from 8 to 16 servers, but errors and latency kept rising: the first 8 servers sit at 95% CPU with a p99 of 2 seconds, the new 8 at 5%. In six hours, 40% of the month’s error budget has gone. Last week’s load test, 200 clients each sending a request as soon as the last one returned, showed a healthy p99 of 120 ms. What is going on, how urgent is it, what do you do first, and why did the test miss it?',
    modelAnswer: `**What is going on.** An L4 balancer spreads connections, not requests. The apps opened their connections when there were 8 servers, and those connections stay where they are, so the new servers get only newcomers. The old ones are at 95%, where queues make every request wait. The autoscaler sees the average: (95 + 5) ÷ 2 = 50%, below its 60% target, so it adds nothing and may soon start removing servers.

**How urgent.** 40% of a 30-day budget in 6 hours is a burn rate of 0.4 × 720 ÷ 6 = 48. The usual page for a 99.9% SLO is 5% in six hours. At this rate the remaining 60% lasts another nine hours. It is an incident now, and the error budget policy applies.

**First: spread the load you already have capacity for.**

1. Hold the autoscaler at 16, so it does not scale in on a misleading average.
2. Make clients reconnect, gradually. Drain the old servers one at a time, or have them close connections in small batches. Never all at once: thousands of clients reconnecting together is its own overload.
3. Do not add more servers. They would sit idle too.

**Why the test missed it.** Its clients waited for each answer before sending the next request, so whenever the server stalled, they stopped sending: coordinated omission. It also began with all its servers in place, so it never tested a scale-out under open connections.

**Then fix it properly.** Balance per request, with an L7 balancer that understands gRPC, or balancing in the client. Limit how long a connection may live, so load spreads after every scale-out. Alert on p99 and on the busiest server, not only the average. Repeat the test at a fixed request rate, and scale out in the middle of it.`,
    rubric: [
      {
        id: 'connections',
        criterion:
          'Explains the imbalance: L4 balances connections, and long-lived ones stay on the original servers.',
        points: 2,
      },
      {
        id: 'average',
        criterion:
          'Sees that the average CPU (about 50%) hides the hot servers, so the autoscaler does nothing.',
        points: 1,
      },
      {
        id: 'burn',
        criterion:
          'Judges the urgency from the budget: 40% in six hours is far past the paging threshold (burn rate about 48).',
        points: 2,
      },
      {
        id: 'first',
        criterion:
          'First moves existing connections to the idle servers, gradually, instead of adding servers.',
        points: 2,
      },
      {
        id: 'load-test',
        criterion:
          'Names coordinated omission, and asks for a fixed request rate with a scale-out during the test.',
        points: 1,
      },
      {
        id: 'durable',
        criterion:
          'Gives a lasting fix: per-request balancing or limited connection lifetimes, and alerts on p99 or the busiest server.',
        points: 1,
      },
    ],
  },
  q3: {
    prompt:
      'A food delivery company has 6 million users a day, each making about 30 requests, mostly in the evening. Ordering runs in one region: a load balancer at 99.99%, one large app server, one database, and synchronous calls to a maps provider and a payment provider, each measured at 99.9%. The business wants to promise restaurants 99.95% a month. Size the app tier, say what you would change and how it should scale, and tell the business what it can promise. Show your numbers and name your assumptions.',
    modelAnswer: `**Traffic to servers.** 6 million × 30 = 180 million requests a day, about 2,100 per second on average. Assume a dinner peak of four times that: about 8,300 per second. Assume 100 ms per request: Little’s Law gives 830 in flight. If a server comfortably holds 50, that is 17 servers. Over three zones, any two must carry the peak, so 9 per zone, **27** in all. The peak ratio, the 100 ms and the 50 are guesses to check against real traffic and a load test at a fixed request rate.

**What can the path deliver today?** Everything is a hard dependency. The two providers alone give 99.9% × 99.9% = 99.8%, before counting our own single server and single database. 99.95% a month allows 21 min 54 s of downtime; 99.8% means about 88 minutes. **Buying better hardware cannot close that gap.** The providers must leave the critical path.

**Changes, in order of effect.**

1. **Make the providers soft.** Accept the order and charge from a queue, with an idempotency key. For maps, use a cached or rough estimate when the provider is slow. Every remaining call has a timeout.
2. **Remove the single copies.** Stateless app servers in three zones, sessions in a shared store, and a database standby in another zone.
3. **Look for what the copies share.** Zones do not protect against a bad deploy, a wrong configuration or a regional fault. Roll out zone by zone, with a fast rollback.

**How it scales.** An L7 balancer, least outstanding requests, cheap health checks that fail open, and draining. The dinner peak comes every day, so scale on a schedule before it, and keep the autoscaler for surprises. Adding app servers adds database connections, so check the database at 8,300 requests per second first: it is likely to be the next limit, and scaling it up is the simplest step.

**What to tell the business.** Do not sign 99.95% yet. Measure the ordering path after the changes, then sign a figure below what it has delivered. Keep the internal SLO tighter than the contract, for example 99.97%, with burn-rate alerts. The providers’ SLAs do not help: they refund part of a bill, not lost orders.

**The trade-off accepted.** A third of the app servers are spare on a normal evening, and an order may be accepted before its payment succeeds, so someone must handle the ones that fail.`,
    rubric: [
      {
        id: 'sizing',
        criterion:
          'Goes from users to peak requests per second to requests in flight to servers, with assumptions stated.',
        points: 2,
      },
      {
        id: 'zone-loss',
        criterion: 'Sizes the app tier so that the remaining zones carry the peak.',
        points: 1,
      },
      {
        id: 'compose',
        criterion:
          'Multiplies the hard dependencies and sees that the two providers alone (99.8%) rule out 99.95%.',
        points: 2,
      },
      {
        id: 'soft',
        criterion:
          'Makes payment and maps soft (queue, cache, fallback) and removes the single app server and database.',
        points: 2,
      },
      {
        id: 'scaling',
        criterion:
          'Scales ahead of the daily peak, with stateless servers, and names the database as the next limit.',
        points: 2,
      },
      {
        id: 'promise',
        criterion:
          'Does not promise 99.95% yet; keeps the SLO tighter than the SLA and does not rely on vendors’ SLAs.',
        points: 1,
      },
    ],
  },
} satisfies Quiz;
