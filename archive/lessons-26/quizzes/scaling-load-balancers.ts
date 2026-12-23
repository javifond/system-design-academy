import type { Quiz } from '../../../src/data/schemas';

export default {
  lesson: 'scaling-load-balancers',
  q1: {
    prompt:
      'A public HTTPS API needs `/v1/payments/*` to go to a payments service and everything else to a general API service. The rate limiter needs each caller’s IP address, and certificates should be managed in one place. Which load balancing setup fits, and what does it cost?',
    options: [
      {
        id: 'A',
        text: 'An L4 passthrough load balancer in front of both services, with TLS terminated on each backend.',
        correct: false,
        why: 'It keeps the client’s address and is cheap per packet, but it never sees the path, so it cannot send `/v1/payments/*` to a different service. Certificates would also live on every backend.',
      },
      {
        id: 'B',
        text: 'An L7 load balancer that terminates TLS, routes on the path, and passes the caller’s address in `X-Forwarded-For`, which the services trust only from the balancer.',
        correct: true,
        why: 'Routing on the path needs a balancer that reads the request, which means terminating TLS there, so certificates live in one place. The backends see the balancer’s address, so the original one travels in a header that you must trust only from your own balancer. The costs: TLS and parsing work on every request, a second connection to the backend, and the balancer becomes a critical component to run redundantly.',
      },
      {
        id: 'C',
        text: 'Two DNS names, one per service, each resolving to a list of backend addresses in rotation.',
        correct: false,
        why: 'Clients would have to change which name they call, and DNS rotation knows nothing about health or load: a dead backend keeps receiving traffic until its record is removed and caches expire.',
      },
      {
        id: 'D',
        text: 'An L4 load balancer with stickiness on the source address, so each caller always reaches the same backend.',
        correct: false,
        why: 'Stickiness does not route by path, and pinning callers to backends makes load uneven, especially behind shared addresses such as a company’s office or a mobile carrier.',
      },
    ],
  },
  q2: {
    prompt:
      'An online shop’s app servers sit behind an L7 load balancer with duration-based sticky cookies lasting a day, and an autoscaling group targeting 60% CPU. During a flash sale the group grows from 6 to 14 servers. Twenty minutes in, the 6 original servers are at 95% CPU and 4-second latency while the 8 new ones idle at 15%. Two of the original servers have just been marked unhealthy and removed; their health check endpoint runs a database query with a 2-second timeout. Error rates are climbing. What is going on, and what do you do first?',
    modelAnswer: `**What is going on.**

1. **Stickiness pins existing users to the old servers.** Every shopper who arrived before the scale-out carries a cookie for one of the original six, so only new shoppers reach the eight new servers. Amazon’s documentation warns of exactly this uneven load after a large scale-up.
2. **The autoscaler sees an average, not the hot servers.** Before the removals, six servers at 95% and eight at 15% averaged about 50%; now the twelve left (four at 95%, eight at 15%) average about 42%. Either way the average sits under the 60% target, so it adds nothing more while the original servers are saturated.
3. **The health check makes it worse.** On a saturated server the database query in the health check misses its 2-second timeout, so the balancer removes the server. Its users lose their sessions, return as newcomers, and the load concentrates on fewer old servers: the next ones to fail the check.

**What to do first.**

1. **Stop the removals:** make the health check cheap (is the process up and able to serve?) and move dependency checks out of the routing decision. If the platform has it, cap how many servers checks may remove, or fail open past a threshold.
2. **Rebalance:** shorten or turn off stickiness for the sale. Users with sessions only in memory will be logged out once, which is better than errors for everyone.

**Then fix it properly:** move sessions to a shared store and drop stickiness; route with least outstanding requests; scale ahead of the next known sale; and alert on the busiest server’s load, not only the average.`,
    rubric: [
      {
        id: 'sticky',
        criterion:
          'Explains the imbalance as sticky sessions keeping existing users on the original servers after the scale-out',
        points: 2,
      },
      {
        id: 'health',
        criterion:
          'Explains that a health check calling the database fails under load and removes servers, which concentrates load further',
        points: 1,
      },
      {
        id: 'first',
        criterion:
          'Acts first on the removals and the imbalance (a cheap health check, reduced stickiness), not by adding servers',
        points: 1,
      },
      {
        id: 'durable',
        criterion:
          'Names the lasting fix: shared session store, no stickiness, a load-aware algorithm and scaling ahead of known peaks',
        points: 1,
      },
    ],
  },
  q3: {
    prompt:
      'Design the load balancing and scaling for a ticketing site that normally serves 2,000 requests a second and expects 40 times that in the first minute of a big sale, announced a week ahead. Users must stay logged in, servers are replaced in daily deploys, and the site runs in three availability zones. Cover the layer of load balancing, session handling, the algorithm, health checks, deploys and scaling.',
    modelAnswer: `**Layers.** An L7 load balancer in every zone, run as a managed, redundant service, terminating TLS and routing by path (static assets to a CDN, the API to app servers). An L4 layer in front is only needed at much larger scale or for non-HTTP traffic.

**Sessions.** Stateless app servers; sessions in a replicated in-memory store with expiry, or in signed tokens. No sticky sessions, so any request can go to any server and scale-out takes effect at once.

**Algorithm.** Least outstanding requests (or power of two choices), because sale requests vary a lot in cost and round robin would keep feeding a slow server.

**Health checks.** A cheap liveness check for routing that does not touch shared dependencies; dependency health goes to monitoring. Fail open, or cap removals, when many servers fail at once.

**Deploys.** Rolling deploys with draining: the balancer stops sending new requests to a server and waits for those in flight (longer than the slowest normal request) before it stops.

**Scaling.** Do not trust the autoscaler for a known spike: raise the minimum capacity well before the sale, warm caches and connection pools, and load-test at the expected peak. Keep target tracking for surprises, scaling up fast and down slowly. Put a queue or waiting room in front of checkout so admissions match what the payment path and database can take: adding app servers does not add database capacity.

**Watch:** latency at the 99th percentile per server, the busiest server against the average, healthy host count per zone, and database connections.`,
    rubric: [
      {
        id: 'stateless',
        criterion:
          'Keeps app servers stateless with sessions in a shared store or tokens, and rejects sticky sessions',
        points: 1,
      },
      {
        id: 'layer',
        criterion:
          'Chooses an L7 balancer for HTTP routing and TLS, redundant across zones, and justifies it',
        points: 1,
      },
      {
        id: 'algorithm-health',
        criterion:
          'Picks a load-aware algorithm and designs health checks that cannot remove the whole fleet at once',
        points: 1,
      },
      {
        id: 'deploys',
        criterion: 'Uses draining for deploys and scale-in',
        points: 1,
      },
      {
        id: 'prescale',
        criterion:
          'Scales ahead of the known spike and protects the database with admission control rather than relying on autoscaling alone',
        points: 2,
      },
    ],
  },
} satisfies Quiz;
