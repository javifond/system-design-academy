import type { Quiz } from '../../../src/data/schemas';

export default {
  lesson: 'availability-patterns',
  q1: {
    prompt:
      'An internal invoicing service runs in one Region across three zones. The business sets an RTO of 4 hours and an RPO of 15 minutes for losing the whole Region, and the budget is tight. Which disaster recovery strategy fits best?',
    options: [
      {
        id: 'A',
        text: 'Pilot light: replicate the database continuously to a second Region, keep application servers deployed but switched off, and rehearse turning them on.',
        correct: true,
        why: 'Continuous replication keeps data loss within minutes, well inside a 15-minute RPO, and starting and scaling the application tier fits in 4 hours with a rehearsed runbook. It is cheap because only the data layer runs all the time. Its risk: starting and scaling servers are control plane operations, which may struggle in the same regional event, so the 4 hours must leave room for that. Keep point-in-time backups too: replication copies corruption.',
      },
      {
        id: 'B',
        text: 'Backup and restore: take nightly backups to another Region and rebuild everything from them if needed.',
        correct: false,
        why: 'Cheapest, but a nightly backup can lose up to a day of invoices, far beyond a 15-minute RPO, and rebuilding everything from scratch risks the 4-hour RTO.',
      },
      {
        id: 'C',
        text: 'Multi-site active/active across two Regions.',
        correct: false,
        why: 'It meets the objectives with room to spare, but it is the most complex and costly option and needs a data layer that takes writes in two Regions. The objectives do not justify it.',
      },
      {
        id: 'D',
        text: 'Nothing extra: three zones already make the service highly available.',
        correct: false,
        why: 'Zones protect against losing a data centre, not the Region. The stated objectives are for losing the Region, so something must run, or be restorable, elsewhere.',
      },
    ],
  },
  q2: {
    prompt:
      'A checkout API runs on 30 servers behind a load balancer. Each server’s health check calls the payments provider’s status endpoint and fails if it is slow. Last night the provider had a 3-minute slowdown: every server failed its health check, the balancer removed them all, and checkout returned errors for 25 minutes. When servers came back, the first few were overwhelmed by queued client retries and failed again. What went wrong, and what do you change?',
    modelAnswer: `**What went wrong.**

1. **A dependency check in the routing health check.** Because every server checks the same provider, they all failed together. That turned a slowdown in one dependency into a full outage: the dependency became a hard one.
2. **The balancer failed closed.** When every server failed, it removed every server. A well-behaved system assumes that if the whole fleet looks unhealthy, the check is the likelier problem, and fails open.
3. **Recovery caused a thundering herd.** Clients had queued and retried, so the first servers back took all of it at once and fell over, stretching 3 minutes into 25.

**What to change.**

1. **Health checks for routing test only the server itself** (liveness and local resources). Monitor the provider separately and alert on it.
2. **Fail open:** configure the balancer (or the routing layer) to keep sending traffic to all servers when all, or most, fail their checks.
3. **Handle the dependency in the request path:** timeouts and a circuit breaker on payments calls, with a clear error or a queued payment when the provider is slow (Lesson 22).
4. **Shed load on recovery:** admit traffic gradually, cap retries on clients with backoff and jitter, and let servers reject excess requests quickly rather than accept all and time out.`,
    rubric: [
      {
        id: 'dependency-check',
        criterion:
          'Identifies the dependency health check as the reason every server failed together',
        points: 2,
      },
      {
        id: 'fail-open',
        criterion: 'Explains failing open when the whole fleet looks unhealthy',
        points: 1,
      },
      {
        id: 'herd',
        criterion:
          'Explains the slow recovery as a thundering herd of queued retries, and fixes it with gradual admission, backoff or load shedding',
        points: 1,
      },
      {
        id: 'request-path',
        criterion:
          'Moves dependency handling into the request path (timeouts, circuit breaker, a degraded response)',
        points: 1,
      },
    ],
  },
  q3: {
    prompt:
      'You run a multi-tenant API for 5,000 business customers in one Region with three zones. Twice this year one customer’s malformed requests crashed servers and took the whole API down, and a bad deploy did the same once. Leadership wants a design that stops one customer or one deploy taking everyone down, and that survives losing a zone with no visible impact. Propose the architecture and say what it costs.',
    modelAnswer: `**Cells.** Split the service into, say, 10 independent cells, each a full stack (app servers, cache, database shard) serving a subset of customers, with no shared state between cells. A thin routing layer maps each customer to a cell by customer ID. A poison request or a flood from one customer now reaches only its cell: about 10% of customers.

**Shuffle sharding within or across cells.** Where workers are shared, give each customer a random pair of workers. A customer that crashes its pair takes down only the customers on the same pair; a customer on a different pair shares at most one of those workers, and keeps working if its client retries on the other.

**Deploys.** Release to one cell at a time, starting with a canary cell, with automated rollback on error rates. A bad deploy then hurts one cell for minutes.

**Zones.** Every cell spans the three zones with static stability: each zone runs at about two-thirds of its tested load, so losing a zone needs no new servers. Routing health checks test only the local server and fail open; zone draining is a manual button that does not depend on the failing zone.

**Overload.** Per-customer rate limits at the router, load shedding with priorities in every service, and client retries with backoff.

**Costs.** A routing layer that must be very simple and very available; more operational surface (monitoring and deploys per cell); some unused capacity per cell and per zone; cross-cell features (search across all customers, global reports) become harder; moving a big customer between cells is a migration.`,
    rubric: [
      {
        id: 'cells',
        criterion:
          'Proposes cells with a thin router keyed by customer, and explains the reduced blast radius',
        points: 2,
      },
      {
        id: 'deploys',
        criterion: 'Deploys cell by cell with a canary and rollback',
        points: 1,
      },
      {
        id: 'zones',
        criterion:
          'Survives a zone with pre-provisioned capacity (static stability) and fail-open, local health checks',
        points: 1,
      },
      {
        id: 'costs',
        criterion:
          'Names real costs: the router, idle capacity, cross-cell features and cell migrations',
        points: 1,
      },
    ],
  },
} satisfies Quiz;
