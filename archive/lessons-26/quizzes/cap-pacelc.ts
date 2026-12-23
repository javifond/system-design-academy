import type { Quiz } from '../../../src/data/schemas';

export default {
  lesson: 'cap-pacelc',
  q1: {
    prompt:
      'A ticketing company runs in two regions, each accepting traffic. A network partition cuts them off from each other for ten minutes. Two operations are affected: adding tickets to a cart, and confirming the purchase of an assigned seat, whose stock is owned by one region. What should each do during the partition?',
    options: [
      {
        id: 'A',
        text: 'Carts keep accepting changes in both regions and merge afterwards; seat purchases are refused, or queued, in the region that cannot reach the seat’s owning region.',
        correct: true,
        why: 'Choose per operation, by its invariant. A cart can be merged after the partition and a lost “add” is cheap to fix, so it favours availability. A seat must never be sold twice, so the region that cannot confirm with the owner must say no (or “pending”), favouring consistency. This is Brewer’s partition mode: limit only the operations whose invariants are at risk.',
      },
      {
        id: 'B',
        text: 'Both operations are refused everywhere until the partition heals.',
        correct: false,
        why: 'Safe but needlessly unavailable: carts have no invariant a merge cannot restore, and even seat sales can continue in the owning region. Refusing everything turns a ten-minute partition into a ten-minute outage.',
      },
      {
        id: 'C',
        text: 'Both operations continue in both regions, and conflicts are settled by last writer wins afterwards.',
        correct: false,
        why: 'Fine for carts, wrong for seats: two buyers in two regions can each be sold the same seat, and last writer wins silently cancels one of two paid tickets.',
      },
      {
        id: 'D',
        text: 'Use a database that is consistent and available, so that no choice is needed.',
        correct: false,
        why: 'Across a network that can partition, no store can be both linearizable and answer every request at every non-failing node. A system labelled that way either runs in one failure domain or makes the choice implicitly when a partition happens.',
      },
    ],
  },
  q2: {
    prompt:
      'Your platform keeps service configuration in a three-node consensus cluster (one node per rack). For the last four hours, writes to it have failed intermittently while reads mostly work; logs show leader elections every few seconds, started by the same node. Network graphs look normal, but that node’s switch shows some dropped packets. Meanwhile deploys fail and two services that read configuration at start-up cannot scale out. What is going on, and what do you do?',
    modelAnswer: `**What is going on.**

1. **A partial partition.** The switch is dropping some traffic, so one node loses contact with the leader while the others can still reach each other, or the reverse. It is not a clean split, so simple “is it up?” checks pass.
2. **The node keeps starting elections.** Each time it stops hearing the leader, it starts an election; elections disrupt the current leader, and writes are blocked until one is settled. The cluster stays consistent, as a consistency-first design should, and pays in write availability.
3. **The blast radius is everything that needs a write or a fresh start.** Deploys need writes; services that read configuration only at start-up cannot start without a healthy cluster.

**What to do.**

1. **Isolate the faulty node:** remove it from the cluster or shut it down, so the two healthy nodes form a stable majority and elect a leader. Then fix or replace the switch.
2. **Watch the right signals:** alert on the rate of leader changes and failed proposals, not only on node health.
3. **Give dependants a degraded mode:** services should start from the last known configuration from a local cache, and deploys should fail clearly rather than hang.
4. **Review placement:** check that a single switch problem cannot isolate a member in this way again, and rehearse partial failures, not only clean node deaths.`,
    rubric: [
      {
        id: 'partial',
        criterion:
          'Identifies a partial (one-sided or intermittent) partition rather than a node failure',
        points: 1,
      },
      {
        id: 'elections',
        criterion:
          'Explains that repeated elections block writes, a consistency-first behaviour costing availability',
        points: 1,
      },
      {
        id: 'isolate',
        criterion:
          'Restores service by isolating the faulty node so a stable majority can elect a leader',
        points: 1,
      },
      {
        id: 'degrade',
        criterion:
          'Adds a degraded mode for dependants (last known configuration) and alerting on leader churn',
        points: 2,
      },
    ],
  },
  q3: {
    prompt:
      'Design the data layer for a flash-sale shop serving Europe and North America from one region on each continent. Cover the product catalogue, carts, stock reservation, payment and order history. For each, state its PACELC choice (during a partition, and in normal running), how it is replicated, and what happens during and after a partition between the regions.',
    modelAnswer: `**Catalogue: \`PA/EL\`.** Asynchronously replicated to both regions and cached at the edge. During a partition each region serves its copy; prices may lag by seconds or minutes. Afterwards, replication catches up.

**Carts: \`PA/EL\`.** Each user’s cart lives in their home region, replicated asynchronously, with a merge rule (a set of adds and removes). During a partition carts keep working everywhere; afterwards, merge, accepting that a removed item might reappear.

**Stock reservation: \`PC/EC\`.** Each product’s stock has one owning region, with synchronous replicas in other zones there. During normal running a reservation from the far region pays a cross-ocean round trip. During a partition the far region cannot reserve that product: show “try again shortly” or sell from a small allocation the far region holds in advance, so it can keep selling without asking. Afterwards, return or reconcile the allocation.

**Payment: \`PC/EC\`,** with idempotency keys. A payment is confirmed only when the order and the stock reservation are durable in the owning region; during a partition, far-region checkouts for those products wait or fail clearly.

**Order history: \`PA/EL\` with read-your-writes.** Replicated asynchronously; a customer’s own recent orders are read from the owning region (or a replica that has caught up past the write), so a new order never seems to vanish.

**Partition mode and recovery.** Detect the partition, switch the far region’s stock to allocation-only mode, queue anything that can wait, and after healing reconcile, refunding and apologising for any oversell.`,
    rubric: [
      {
        id: 'per-operation',
        criterion:
          'Makes a different choice per data type: availability for catalogue and carts, consistency for stock and payment',
        points: 2,
      },
      {
        id: 'latency',
        criterion:
          'States the normal-running latency cost of the consistent choices (the else half of PACELC)',
        points: 1,
      },
      {
        id: 'partition-mode',
        criterion:
          'Defines a partition mode for stock (refuse, queue or pre-allocated quota) and a recovery or compensation step',
        points: 1,
      },
      {
        id: 'ryw',
        criterion: 'Gives customers read-your-writes on their own orders',
        points: 1,
      },
    ],
  },
} satisfies Quiz;
