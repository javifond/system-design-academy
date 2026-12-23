import type { Quiz } from '../../../src/data/schemas';

export default {
  lesson: 'replication-sync-async',
  q1: {
    prompt:
      'Your payments service runs PostgreSQL with one asynchronous standby in another availability zone, and automatic failover. Finance asks for one guarantee: a payment the API has confirmed must never disappear in a failover. Which change gives that, and what does it cost?',
    options: [
      {
        id: 'A',
        text: 'Make replication synchronous: list two standbys in `synchronous_standby_names` with `ANY 1`, keep `synchronous_commit = on`, and on failover promote whichever synchronous standby has received the furthest log position. Commits get slower by a round trip and a remote flush, and stall if neither standby answers.',
        correct: true,
        why: 'A confirmed payment is then on durable storage on at least one standby before the API answers. With `ANY 1`, only one of the two is sure to have it, so failover must promote the standby with the furthest log position; promoting that one loses nothing. Waiting for any one of two keeps a single slow or dead standby from stopping every commit. The price is commit latency on every write, and a stall, not data loss, if both standbys are gone.',
      },
      {
        id: 'B',
        text: 'Switch to MySQL with semi-synchronous replication, which guarantees committed transactions reach a replica.',
        correct: false,
        why: 'Only while semi-sync holds. If no replica acknowledges within the timeout (10 seconds by default), the source reverts to asynchronous replication, so the guarantee disappears exactly when a replica is slow, which is when failovers tend to happen.',
      },
      {
        id: 'C',
        text: 'Add two more asynchronous standbys, so there is always an up-to-date copy to promote.',
        correct: false,
        why: 'More async copies do not change the promise: the leader still answers before any of them has the payment. Each may be missing the last acknowledged writes when the leader dies.',
      },
      {
        id: 'D',
        text: 'Take backups every five minutes, so at most five minutes of payments can be lost.',
        correct: false,
        why: 'That bounds the loss at five minutes instead of removing it, and restoring from a backup is far slower than a failover. Backups protect against mistakes and corruption; they do not make acknowledgements durable.',
      },
    ],
  },
  q2: {
    prompt:
      'A social app moved profile and feed reads to three read replicas last week. Since then, support has two kinds of ticket: “I changed my avatar and it changed back” and “a comment appears, disappears and appears again when I refresh”. The replica lag graph shows about 50 ms most of the time, and 20 to 40 seconds every night while a batch job rewrites recommendation tables. What is happening, and what do you fix first?',
    modelAnswer: `**What is happening.**

1. **Read-your-writes is broken.** The avatar write goes to the leader, but the next page load reads from a replica that has not applied it yet. During the nightly batch, “yet” means up to 40 seconds, so the user sees the old avatar and thinks the change was lost.
2. **Monotonic reads are broken.** The load balancer spreads each refresh across three replicas with different lag. One refresh hits a replica that has the comment, the next hits one that does not, so the comment appears and disappears.
3. **The batch job causes the spikes.** It writes heavily to the leader, every replica must replay those writes, and normal changes queue behind them.

**Fix first, in this order.**

1. **Read your own data from the leader.** After a user writes, route that user’s reads to the leader for a window longer than normal lag, or always read a user’s own profile from the leader. Better still, record the leader’s log position after the write and read from a replica only once it has replayed past it.
2. **Pin each session to one replica,** for example by hashing the user ID, so successive reads never go back in time.
3. **Throttle the batch job by replica lag,** pausing it when replicas fall behind, or move it off peak; and alert on lag in seconds per replica.
4. **Guard against bad replicas:** take a replica out of the read pool when its lag passes a threshold.`,
    rubric: [
      {
        id: 'ryw',
        criterion:
          'Identifies the avatar ticket as a read-your-writes violation caused by reading from a lagging replica',
        points: 1,
      },
      {
        id: 'monotonic',
        criterion:
          'Identifies the flickering comment as a monotonic reads violation from reads spread across replicas with different lag',
        points: 1,
      },
      {
        id: 'routing',
        criterion:
          'Fixes reads with leader reads for the writer (or log-position checks) and session pinning to one replica',
        points: 2,
      },
      {
        id: 'lag-source',
        criterion:
          'Links the spikes to the batch job and throttles it by lag, with alerting on lag',
        points: 1,
      },
    ],
  },
  q3: {
    prompt:
      'Design replication for an online shop’s order database. The primary runs in Frankfurt across three availability zones. Customers are in Europe and North America. Requirements: a confirmed order must survive the loss of any one machine or one zone; product and order-history pages must be fast on both continents; checkout may be a little slower. Choose acknowledgement modes, where replicas go, how reads are routed and how failover works.',
    modelAnswer: `**Acknowledgement.** Two standbys in the other two Frankfurt zones, synchronous with a quorum of one (\`ANY 1\`), so a confirmed order is durable in a second zone before the customer sees “order placed”. The extra latency is a round trip between zones, a few milliseconds, which checkout can afford. One standby being down does not stall commits.

**Far copies.** An asynchronous replica in North America for reads. Making it synchronous would add a transatlantic round trip to every commit for no durability gain the zone standbys don’t already give.

**Read routing.**
- Product pages and other customers’ data: nearest replica; a few seconds of staleness is fine.
- A customer’s own orders right after checkout: the leader, or a replica that has replayed past the order’s log position, so the new order is always there (read-your-writes).
- Sessions pinned to one replica to keep reads monotonic.

**Failover.** Automatic only within Frankfurt, and only to the synchronous standby that has received the furthest log position (with a quorum, only one may have the latest commits), so nothing acknowledged is lost. Fence the old leader before promoting (cut its network access or storage) to avoid split brain. Promoting North America is a manual decision, because its async replica may be missing recent orders; write down how much loss that means and when it is worth it.

**Operations.** Alert on lag per replica and on log retained for replication slots; restore a backup regularly, because replicas copy mistakes too.`,
    rubric: [
      {
        id: 'sync-quorum',
        criterion:
          'Uses synchronous replication to standbys in other zones, with a quorum so one slow standby does not stall commits',
        points: 2,
      },
      {
        id: 'async-far',
        criterion: 'Keeps the cross-region replica asynchronous and explains the latency reason',
        points: 1,
      },
      {
        id: 'read-routing',
        criterion:
          'Routes a customer’s own recent orders to the leader or a caught-up replica, and other reads to the nearest replica',
        points: 1,
      },
      {
        id: 'failover',
        criterion:
          'Defines failover: promote only a synchronous standby automatically, fence the old leader, cross-region promotion as a deliberate decision',
        points: 1,
      },
    ],
  },
} satisfies Quiz;
