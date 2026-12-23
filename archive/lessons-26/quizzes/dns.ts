import type { Quiz } from '../../../src/data/schemas';

export default {
  lesson: 'dns',
  q1: {
    prompt:
      'Checkout runs in two regions behind Route 53 failover records with health checks. The records have a TTL of 3,600 s. Someone proposes cutting the TTL to 5 s “so failover is instant”. What is the main trade-off?',
    options: [
      {
        id: 'A',
        text: 'Clients that honour the TTL fail over much sooner, at the cost of many more lookups, more latency on cache misses and a higher DNS bill. Clients that hold answers longer, such as browsers with a one-minute minimum, gain little.',
        correct: true,
        why: 'A shorter TTL makes resolvers ask again sooner, so a failover reaches them sooner, but every expiry means another query and a full lookup for some users. The gain is capped by caches that keep answers longer than the TTL: Chromium keeps entries for at least a minute, and some runtimes cache for much longer. Amazon recommends 60 s or less for records with health checks, not near zero.',
      },
      {
        id: 'B',
        text: 'Failover becomes instant for every client, because resolvers must refresh within 5 s.',
        correct: false,
        why: 'A TTL is a maximum, not a promise. Browsers, operating systems and runtimes apply their own rules, and a client mid-connection keeps using the address it already has.',
      },
      {
        id: 'C',
        text: 'The authoritative servers get less load, because answers are smaller.',
        correct: false,
        why: 'The answer size barely changes. A shorter TTL means resolvers come back more often, so the authoritative servers get more queries, not fewer.',
      },
      {
        id: 'D',
        text: 'Users are protected if the DNS provider goes down, because they re-resolve more often.',
        correct: false,
        why: 'The opposite. With a long TTL, cached answers keep working through a provider outage for longer. With 5 s, names drop out of caches almost immediately once the authoritative servers are unreachable.',
      },
    ],
  },
  q2: {
    prompt:
      'You plan to launch `status.example.com` at 10:00. At 09:30 a colleague points an uptime monitor at it, before the record exists. At 10:00 you create the `A` record. At 10:20, querying your authoritative server directly returns the new address and the page loads on your phone over mobile data, but the monitor and everyone on the office network still get `NXDOMAIN`. The zone’s `SOA` record has a TTL of 3,600 s and a `MINIMUM` of 3,600. What went wrong, and what do you do first?',
    modelAnswer: `**What went wrong.** Negative caching. The monitor asked for \`status.example.com\` before it existed, so the office's recursive resolver got \`NXDOMAIN\` and cached that answer for the lesser of the \`SOA\` record's TTL and its \`MINIMUM\` field: here, 3,600 s. Until about 10:30 (an hour after the first negative answer it cached, and later if it re-cached one) that resolver keeps saying the name does not exist, whatever the authoritative server now says. Your phone uses a different resolver that never cached the negative answer.

**First: flush the cache you control.** If the company runs the office resolver, flush the cached entry for \`status.example.com\` there. For resolvers you do not run, there is nothing to change on your side: the record is correct, and the negative entries expire within the hour. Tell people that rather than changing records again, which does not help.

**Then prevent it.**
- Create records before anything points at them: monitors, links, emails, certificate requests.
- Lower the \`SOA\` \`MINIMUM\` (and the \`SOA\` TTL), for example to 300 s, so negative answers do not stick for an hour.
- When checking a change, query several public resolvers, not only your authoritative server.`,
    rubric: [
      {
        id: 'negative-cache',
        criterion: 'Identifies the cached `NXDOMAIN` (negative caching) from the early lookup',
        points: 2,
      },
      {
        id: 'soa-ttl',
        criterion:
          'Says the negative answer lasts the lesser of the `SOA` TTL and `MINIMUM`, here up to an hour',
        points: 2,
      },
      {
        id: 'flush-first',
        criterion:
          'Flushes the resolver they control first, and does not keep changing correct records',
        points: 2,
      },
      {
        id: 'create-before-use',
        criterion: 'Creates records before anything looks them up',
        points: 1,
      },
      {
        id: 'lower-minimum',
        criterion: 'Lowers the `SOA` `MINIMUM` or checks from several resolvers in future',
        points: 1,
      },
    ],
  },
  q3: {
    prompt:
      'Your product runs in one region in Europe and one in the Americas. You want users to reach the nearer healthy region, to survive the loss of a whole region within a few minutes, and to let enterprise customers point their own apex domain (for example `customer.com`) at you. Design the DNS and traffic layer. Say what DNS does here, what it cannot do, and what you put in front of it.',
    modelAnswer: `**Routing.** Use latency-based (or location-based) records so each resolver gets the nearer region, with health checks on each region and failover to the other when one fails. TTL of 60 s or less on those records, as Amazon recommends for health-checked records.

**What DNS cannot do.** Failover reaches each client only when its caches let go: resolvers that honour the TTL within a minute, browsers after at least a minute, some runtimes much later, and open connections not at all. So "a few minutes" is realistic for most users, never "instant", and never for every client.

**What goes in front.** For faster and more even failover, give the product an anycast address through a global load balancer or CDN. The address never changes; the provider moves traffic between regions behind it in seconds. DNS then only has to point at that address, and its TTL stops mattering for failover.

**Customer apex domains.** A customer cannot put a \`CNAME\` at \`customer.com\`. Offer:
- fixed anycast addresses they can put in \`A\` and \`AAAA\` records, which is why the anycast front helps here too; or
- an alias or flattened record at their DNS provider, if it supports one; and
- a \`CNAME\` for \`www.customer.com\`, which always works.
Issue and renew their TLS certificates automatically (Lesson 2).

**Your own DNS as a dependency.** Use a DNS provider with anycast, consider a second provider serving the same zone, and keep a way into your own tools that does not depend on your DNS.`,
    rubric: [
      {
        id: 'routing-health',
        criterion: 'Uses latency or location routing with health checks and failover per region',
        points: 2,
      },
      {
        id: 'ttl-limits',
        criterion:
          'Explains that failover speed is bounded by TTL and by caches that ignore it, with a sensible TTL',
        points: 2,
      },
      {
        id: 'apex',
        criterion:
          'Handles customer apex domains without a `CNAME`: fixed addresses, alias or flattening',
        points: 2,
      },
      {
        id: 'anycast-front',
        criterion: 'Puts an anycast address or global load balancer in front for fast failover',
        points: 1,
      },
      {
        id: 'dns-dependency',
        criterion: 'Treats the DNS provider as a dependency: redundancy or a way in without it',
        points: 1,
      },
    ],
  },
} satisfies Quiz;
