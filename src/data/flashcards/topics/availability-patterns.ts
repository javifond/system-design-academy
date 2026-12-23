import type { Flashcard } from '../../schemas';

const lesson = 'availability-and-resiliency';

export default [
  {
    id: 'l21-two-conditions',
    lesson,
    front: 'Redundancy improves availability only if which two things hold?',
    back: 'The copies fail independently (separate zones, no shared dependency), and traffic actually moves to the survivor when one fails (a failover or routing change that works).',
    kind: 'concept',
  },
  {
    id: 'l21-active-passive',
    lesson,
    front: 'Active-passive vs active-active?',
    back: 'Active-passive: a standby takes over on failure; cheaper, but the failover path is rarely exercised. Active-active: every site serves all the time; no failover step, but each needs headroom and writes in many places need conflict handling.',
    kind: 'trade-off',
  },
  {
    id: 'l21-rto-rpo',
    lesson,
    front: 'RTO vs RPO?',
    back: 'RTO: the longest acceptable time from interruption to restored service. RPO: the longest acceptable time since the last recovery point, so how much data you may lose. Both are business decisions.',
    kind: 'concept',
  },
  {
    id: 'l21-dr-tiers',
    lesson,
    front: 'AWS’s four disaster recovery strategies, cheapest first?',
    back: 'Backup and restore; pilot light (data replicating, app tier off); warm standby (scaled-down full copy that can serve at once); multi-site active/active (no failover, near-zero recovery time, highest cost).',
    kind: 'concept',
  },
  {
    id: 'l21-replication-backup',
    lesson,
    front: 'Why is replication not a backup?',
    back: 'It copies every change within moments, including corruption and deletions. Only point-in-time backups let you go back to before the mistake.',
    kind: 'trade-off',
  },
  {
    id: 'l21-static-stability',
    lesson,
    front: 'Static stability across three zones: the numbers?',
    back: 'Overprovision by 50%, so each zone runs at about 66% of its tested load. Losing a zone fills the other two to capacity with no new servers launched.',
    kind: 'number',
  },
  {
    id: 'l21-data-plane',
    lesson,
    front: 'Why fail over with data plane operations only?',
    back: 'Control planes (launching, configuring) have lower availability goals than data planes and are often what struggles during a large event. A failover that needs them may not run when you need it.',
    kind: 'concept',
  },
  {
    id: 'l21-dns-ttl',
    lesson,
    front: 'DNS failover: the caveat, and Route 53’s advice?',
    back: 'Resolvers keep cached answers until the TTL runs out, and some clients longer, so traffic moves slowly. Route 53 advises a TTL of 60 s or less on records with health checks.',
    kind: 'number',
  },
  {
    id: 'l21-cells',
    lesson,
    front: 'What is a cell, and what does it buy you?',
    back: 'An isolated, full copy of the workload serving a subset of customers, sharing no state with other cells, behind a thin router. With 10 cells, one failing leaves 90% of requests unaffected; deploys go cell by cell.',
    kind: 'concept',
  },
  {
    id: 'l21-shuffle',
    lesson,
    front: 'Shuffle sharding with 8 workers in pairs?',
    back: '28 combinations: each customer gets a random pair. A poison customer’s pair fails, and so do the customers on the same pair (1/28 of them). A customer on a different pair shares at most one worker with it, so retrying on the other keeps it working. 7× better than 4 plain shards.',
    kind: 'number',
  },
  {
    id: 'l21-fail-open',
    lesson,
    front: 'Why should health checks fail open?',
    back: 'One bad server should be removed, but if every server fails at once the check (or a shared dependency) is the likely fault. Removing all servers turns a dependency blip into a full outage.',
    kind: 'concept',
  },
  {
    id: 'l21-shedding',
    lesson,
    front: 'Load shedding vs graceful degradation?',
    back: 'Shedding rejects excess requests early so accepted ones finish in time. Degradation reduces the work per request (cached or simpler results). Both need testing: the code path you never use often does not work.',
    kind: 'trade-off',
  },
] satisfies Flashcard[];
