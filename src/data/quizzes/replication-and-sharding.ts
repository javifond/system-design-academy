import type { Quiz } from '../schemas';

export default {
  lesson: 'replication-and-sharding',
  q1: {
    prompt:
      'An orders database has one primary and four asynchronous read replicas. The primary is now at 90% CPU, almost all of it writes; the replicas are at 60%. Every query and transaction concerns one merchant, and no merchant is more than 1% of the load. The primary is already the largest machine you can buy. What do you do?',
    options: [
      {
        id: 'A',
        text: 'Add four more replicas and send every read to them, including the merchant’s own order page.',
        correct: false,
        why: 'The load is writes, and every replica replays every write, so more replicas take nothing off the primary. It also makes things worse for users: the merchant’s own page can now miss an order placed a second ago.',
      },
      {
        id: 'B',
        text: 'Shard by merchant, with many more logical shards than machines, and replicate each shard.',
        correct: true,
        why: 'Only splitting the data divides the writes. The merchant is in every query, has many values and is evenly used, so requests and transactions stay on one shard. Many logical shards make the next growth a move of whole shards, not a re-split. Each shard still needs a standby, because sharding alone adds machines that can fail.',
      },
      {
        id: 'C',
        text: 'Partition the orders table by month on the primary, so that each write touches a smaller table.',
        correct: false,
        why: 'A good first step when the trouble is table size, old data or maintenance. Here every partition would still share one machine’s processors, and all new orders go to the current month.',
      },
      {
        id: 'D',
        text: 'Shard by the order’s creation time, in ranges, so that each new range can go to a new machine and old ranges never need to move again.',
        correct: false,
        why: 'All new orders have the newest time, so one shard takes nearly every write: the same hot primary with more machines around it. A query for one merchant would also visit every shard.',
      },
    ],
  },
  q2: {
    prompt:
      'A ticket shop runs one PostgreSQL primary with a synchronous standby and two asynchronous read replicas. At 10:00 the synchronous standby’s disk dies, and checkout hangs for everyone. An engineer switches to asynchronous commits, and checkout recovers. At 13:00 the primary’s machine dies, and the failover tool promotes one of the two replicas. Customers now say that tickets they paid for at 12:59 are missing. Meanwhile the old primary has restarted, and one app server is still writing to it. Explain each symptom, say what you do now, and what you change so that it does not happen again.',
    modelAnswer: `**The symptoms.**

- **Checkout hung at 10:00** because the only synchronous standby was gone. Commits wait for an acknowledgement that cannot arrive. Nothing was lost; the design chose durability over availability, with a single point of failure on the durability side.
- **Tickets are missing** because, after the switch, the primary confirmed orders before any replica had them. The promoted replica was behind, so the last orders exist only on the old primary. If the tool did not compare log positions, it may also have picked the worse of the two replicas.
- **The old primary still takes writes:** split brain. Nobody fenced it, so orders are now being added on both sides.

**Now, in order.**

1. **Fence the old primary.** Cut it off from the app servers, and restart or reconfigure the one that still writes to it. Every minute adds rows to merge.
2. **Keep its disk.** It holds the only copy of the 12:59 orders and of those written since. Do not wipe it or reattach it as a replica.
3. **Reconcile.** Compare orders on both sides, and with the payment provider’s records. Copy over the missing ones, and handle the seats sold twice by refund or re-seating.
4. **Give the new primary standbys** before you call it recovered: until then, one more failure loses data again.

**So that it does not happen again.**

- **Two synchronous candidates in different zones, with \`ANY 1\`.** One dead standby no longer stops checkout. If both go, commits stall, and that is a decision to make on purpose.
- **Promote the standby with the furthest log position.** With \`ANY 1\` a confirmed order may be on only one of them.
- **Fencing is part of failover,** not a manual step after it.
- **Alert on the mode.** Someone turned the guarantee off at 10:00, and three hours later nobody remembered. Page when synchronous replication is off or a standby is missing.

**The trade-off.** Every order waits for a round trip to a second zone, and the shop accepts a stall when both standbys are gone, in exchange for never losing a paid ticket.`,
    rubric: [
      {
        id: 'stall',
        criterion:
          'Explains the hang: commits wait for the only synchronous standby, which is gone.',
        points: 1,
      },
      {
        id: 'lost',
        criterion:
          'Explains the missing tickets: async confirms before replicas have the write, and the promoted one was behind.',
        points: 2,
      },
      {
        id: 'fence',
        criterion: 'Recognises split brain, and fences the old primary before anything else.',
        points: 2,
      },
      {
        id: 'reconcile',
        criterion:
          'Keeps the old primary’s data and reconciles both sides, for example against payment records.',
        points: 2,
      },
      {
        id: 'quorum',
        criterion:
          'Uses at least two synchronous candidates with a quorum of one, and promotes the one with the furthest log position.',
        points: 2,
      },
      {
        id: 'alert',
        criterion: 'Alerts when the durability guarantee is off or a standby is missing.',
        points: 1,
      },
    ],
  },
  q3: {
    prompt:
      'Design the data tier for a project-management product: 40,000 company accounts, one of them 50 times larger than the median. One PostgreSQL primary can no longer carry the writes. Users must always see their own edits, a confirmed edit must survive the loss of a zone, and a cache of 10 servers sits in front. Choose the shard key and placement, routing, acknowledgement, read routing, and how the database and the cache grow. Name what you give up.',
    modelAnswer: `**Shard key: the account.** Almost every query and transaction is about one account, there are 40,000 of them, and projects, tasks and comments can all carry the same key, so joins and transactions stay on one shard. Screens that cross accounts, such as internal reports, go to a separate analytics copy fed by logical replication.

**Placement.** Hash each account into many logical shards, say 480, and keep a small map from logical shard to machine. Do not hash straight to machines: \`mod N\` would move most accounts each time N changes. Give the largest account its own entry in the map, so it can have its own machine. If one account ever outgrows a machine, split it by project, and accept scatter-gather for its account-wide screens.

**Routing.** A library in the application, or a proxy if several services in different languages need the map. The map is small, cached everywhere, versioned, and changed in one step.

**Acknowledgement.** Each shard has two standbys in the other two zones, synchronous with \`ANY 1\`. A confirmed edit is then in two zones. Failover promotes the standby with the furthest log position and fences the old primary. More replicas are asynchronous, for reads.

**Reads.** After an edit, remember its log position in the session. Read from a follower only when it has replayed past that position, and from the leader otherwise. Pin a session to one follower, so pages do not go back in time.

**Growing the database.** Move whole logical shards: copy, keep in step, verify by comparing reads, switch, and delete the old copy last. No row changes its logical shard.

**Growing the cache.** Consistent hashing with virtual nodes, so the eleventh server takes about one key in eleven, a little from each server. Add servers one at a time, and change the server list everywhere in one step. Cap the load per server, so one busy key spills over.

**What I give up.** Each commit pays a round trip between zones. Queries across accounts are slow or go elsewhere. The map is critical: if it is wrong, data looks lost. And I run many small failovers instead of one large one, so they must be automatic and rehearsed.`,
    rubric: [
      {
        id: 'key',
        criterion:
          'Shards by account, and says why: it is in the hot queries, has many values, and keeps related rows together.',
        points: 2,
      },
      {
        id: 'giant',
        criterion:
          'Has a plan for the giant account: its own placement, or a further split with its cost.',
        points: 2,
      },
      {
        id: 'logical',
        criterion:
          'Uses many logical shards mapped to machines, so growth moves whole shards; verifies before switching.',
        points: 2,
      },
      {
        id: 'ack',
        criterion:
          'Confirms edits only once a second zone has them, without depending on a single standby.',
        points: 1,
      },
      {
        id: 'reads',
        criterion: 'Gives read-your-writes with the leader or a log position.',
        points: 1,
      },
      {
        id: 'cache',
        criterion:
          'Grows the cache with consistent hashing and virtual nodes, and says how few keys move.',
        points: 1,
      },
      {
        id: 'cost',
        criterion:
          'Names real costs, such as commit latency, cross-account queries or a critical shard map.',
        points: 1,
      },
    ],
  },
} satisfies Quiz;
