import type { Flashcard } from '../../schemas';

const lesson = 'request-path';

export default [
  {
    id: 'l3-lookup-path',
    lesson,
    front: 'Who takes part when a resolver looks up a name it has never seen?',
    back: 'The stub resolver asks a recursive resolver. That resolver asks a root server (referral to the TLD), the TLD server (referral to the domain’s servers), then the authoritative server, which gives the answer. Each answer and referral is cached.',
    kind: 'concept',
  },
  {
    id: 'l3-ttl-maximum',
    lesson,
    front: 'Does a TTL guarantee when clients will see a change?',
    back: 'No. It is a maximum. Resolvers may cap it lower; browsers and runtimes apply their own rules: Chromium keeps entries at least a minute, and Java 21 and earlier with a security manager caches forever. Open connections ignore DNS entirely.',
    kind: 'trade-off',
  },
  {
    id: 'l3-ttl-migration',
    lesson,
    front: 'How do you move a name to a new address safely?',
    back: 'Lower the TTL at least one old TTL before the move. Change the record. Keep the old endpoint working until its traffic drains to zero. Then raise the TTL again.',
    kind: 'concept',
  },
  {
    id: 'l3-negative-cache',
    lesson,
    front: 'How long can a resolver cache “this name does not exist”?',
    back: 'For the lesser of the zone’s `SOA` record TTL and its `MINIMUM` field (RFC 2308).',
    kind: 'number',
  },
  {
    id: 'l3-cname-apex',
    lesson,
    front: 'Why can’t you put a `CNAME` at the zone apex, and what do you use instead?',
    back: 'A name with a `CNAME` may hold no other records, and the apex always has `NS` and `SOA`. Use a provider alias, CNAME flattening or plain `A`/`AAAA` records. An `HTTPS` record in alias mode helps only clients that look it up, so it goes alongside them.',
    kind: 'concept',
  },
  {
    id: 'l3-root',
    lesson,
    front: 'How many root servers are there?',
    back: '13 identifiers (A to M) run by 12 organisations, served by about 2,058 instances worldwide (December 2026) using anycast.',
    kind: 'number',
  },
  {
    id: 'l3-anycast-risk',
    lesson,
    front: 'What is the main risk of anycast?',
    back: 'Availability depends on route announcements. Withdraw them, by bug or by design, and the address disappears everywhere at once, even with healthy servers (Meta 2021, Cloudflare 1.1.1.1 2025).',
    kind: 'trade-off',
  },
  {
    id: 'l3-udp-tcp',
    lesson,
    front: 'When does DNS use TCP instead of UDP?',
    back: 'When an answer is too big for UDP (512 bytes without extensions), it is truncated with the `TC` flag and the client retries over TCP. Implementations must support both, so blocking TCP on port 53 breaks large answers.',
    kind: 'concept',
  },
  {
    id: 'l3-serve-stale',
    lesson,
    front: 'What is serve-stale, and what are its limits?',
    back: 'A resolver that cannot reach the authoritative servers may keep using expired answers, sent with a short TTL (30 s recommended), for 1 to 3 days. It only helps names already in its cache.',
    kind: 'concept',
  },
  {
    id: 'l3-failover-ttl',
    lesson,
    front: 'What TTL does Amazon recommend for Route 53 records with health checks?',
    back: '60 seconds or less, so clients pick up changes in health quickly.',
    kind: 'number',
  },
  {
    id: 'l3-round-robin',
    lesson,
    front: 'Why are several `A` records for one name a poor load balancer?',
    back: 'Clients pick one at random and cache it; nothing health-checks the addresses, so a dead one keeps being handed out. DNS also cannot see server load.',
    kind: 'trade-off',
  },
  {
    id: 'l3-dns-vs-lb',
    lesson,
    front: 'DNS-based routing vs a load balancer: which decides what?',
    back: 'DNS decides once per lookup and is cached, so it suits choosing a region and coarse failover. A load balancer decides per connection or request and reacts in seconds, so it picks the server.',
    kind: 'trade-off',
  },
] satisfies Flashcard[];
