import type { Quiz } from '../schemas';

export default {
  lesson: 'consistency-and-caching',
  q1: {
    prompt:
      'Users change their display name, the page reloads, and now and then the old name comes back and stays for up to five minutes. Writes go to the leader and then delete the cached profile. On a miss, the app reads one of three replicas, usually under a second behind, and caches the row for five minutes. Which change fixes the cause?',
    options: [
      {
        id: 'A',
        text: 'After a write, refill the cache only from the leader, or from a replica that has reached that write’s log position.',
        correct: true,
        why: 'The delete arrives before the replica has the change, so the miss reads the old row and caches it for five minutes. Refilling from a copy known to include the write removes that. A smaller race remains, a slow reader that fetched the row before the write; leases or versions close it.',
      },
      {
        id: 'B',
        text: 'Cut the TTL from five minutes to thirty seconds.',
        correct: false,
        why: 'This shortens the symptom and keeps the cause: the old name is still cached after a write, for up to thirty seconds. It also multiplies misses for every profile nobody has changed. A TTL is the bound on a mistake, not the fix for it.',
      },
      {
        id: 'C',
        text: 'Make the leader wait until one of the three replicas has confirmed each commit, so that a write is always on two machines before the user sees success and the cached profile is deleted.',
        correct: false,
        why: 'That protects the write if the leader is lost, and makes every commit slower. The miss may still go to one of the other two replicas, which can be behind. Confirming receipt is also not the same as having applied the change for readers.',
      },
      {
        id: 'D',
        text: 'Switch the cache from LRU to LFU eviction, so that profiles read often are kept.',
        correct: false,
        why: 'Eviction decides what to drop when memory is full. Here nothing was dropped too early: a wrong value was stored. Keeping popular entries longer would, if anything, keep the wrong name in place.',
      },
    ],
  },
  q2: {
    prompt:
      'A loyalty service keeps point balances in a Dynamo-style store with N = 3, W = 2, R = 2 and last writer wins. To redeem, the app reads the balance, subtracts in code and writes the result back. While one rack was down for an hour, some customers spent the same points twice, and some saw their balance go down, back up, and down again. A colleague says “R + W > N, so reads are always current; let’s set W = 3 to be safe”. What is happening, is the colleague right, and what do you change, in what order?',
    modelAnswer: `**What is happening.** Two separate problems.

- **Double spending is a race, with or without the outage.** Two redemptions read 100, each subtracts 80, and each writes 20. Both writes reach a quorum, because quorums do not order concurrent writes. Last writer wins keeps one 20 and silently drops the other. 160 points were spent from 100.
- **The balance that jumps is the outage.** With replicas down, a sloppy quorum sends reads and writes to healthy stand-ins. A read set and a write set can then miss each other, so one read sees the new balance and the next an older one. Hinted handoff brings the owners up to date later.

**Is the colleague right?** No, twice. R + W > N promises that the sets overlap, and only while the quorum is strict; it does not make the store linearizable. And W = 3 does not stop two clients from reading the same balance. What it does add, with a strict quorum, is that one replica down stops every write.

**What to change, in order.**

1. **Limit the damage now.** Enter a partition mode: refuse redemptions, or cap them at a small amount, while replicas are missing. Earning points can continue.
2. **Make redemption one atomic step.** Send all writes for an account through one leader, or use a conditional write that is serialised per account: “subtract 80 if the version is still 7”. The loser retries and sees the real balance.
3. **Record redemptions, not only the balance.** Append an entry with a unique redemption ID. Entries can be merged and checked; an overwritten number cannot.
4. **Relax the reads that only display.** The balance on the home screen can be slightly stale. Check the real one at redemption. To stop it going backwards, give the session monotonic reads.
5. **Reconcile.** Compare redemptions with points earned, find the overdrawn accounts, and decide whether to charge, block or forgive.
6. **Test it** with two simultaneous redemptions, and again with a replica stopped.`,
    rubric: [
      {
        id: 'race',
        criterion:
          'Explains the double spend as concurrent read-then-write on the same balance, with last writer wins dropping one result.',
        points: 2,
      },
      {
        id: 'overlap',
        criterion:
          'Says that R + W > N gives overlap, not linearizability, and that sloppy quorums can break even the overlap during the outage.',
        points: 2,
      },
      {
        id: 'w3',
        criterion:
          'Rejects W = 3: it does not order concurrent writes, and one replica down would stop writes.',
        points: 1,
      },
      {
        id: 'atomic',
        criterion:
          'Moves redemption to a single leader or a conditional write that is serialised per account.',
        points: 2,
      },
      {
        id: 'partition-mode',
        criterion:
          'Defines what redemption does while replicas are missing, separately from less risky operations.',
        points: 1,
      },
      {
        id: 'reconcile',
        criterion:
          'Finds and settles the accounts already overdrawn, rather than only preventing new ones.',
        points: 1,
      },
    ],
  },
  q3: {
    prompt:
      'A food delivery app runs in two regions, with the database leader in one and a replica in the other. It serves 40,000 reads a second at peak; the database can serve 8,000. Design the data access for five things: restaurant menus, the courier’s position on the map, the status of your own order, redeeming a single-use voucher, and blocking a courier who has been banned. For each, say how stale it may be, which mechanism you use, and what happens while the regions cannot reach each other. Then say how you protect the database when the cache is cold.',
    modelAnswer: `**Start from the number.** 40,000 reads against a capacity of 8,000 means that caches and replicas must absorb at least 32,000 a second: an 80% hit rate at peak, before any safety margin. An empty cache is five times too much load, so the cache is part of the system’s availability.

| Operation | May be stale by | Mechanism | Regions cut off |
|---|---|---|---|
| Menus | A minute or two | Cache-aside, delete on write, jittered TTL. Check price and availability at the leader when ordering | Serve the cached menu, beyond its normal expiry up to a hard limit |
| Courier position | A few seconds | Keep the latest position in a regional in-memory store, with a short TTL. Last writer wins is right: only the newest matters | Keep showing it in the courier’s own region |
| Your own order status | Others’ updates by seconds; your own actions never | Replica once it has reached your last write’s log position, else the leader | Show the last known status, marked with its time |
| Redeeming a voucher | Nothing | Conditional write at the leader: “set used, if unused” | Refuse in the far region, and offer to continue without the voucher |
| Ban on a courier | Close to nothing | Check at the leader, or a very short cache with an explicit push of the ban | Fail closed for new deliveries: assign none to a courier you cannot check |

**In normal running (the “else” of PACELC)** only the voucher and the final order pay a cross-region round trip. Menus and positions are read in the region.

**Protecting the database from a cold cache.**

1. **Coalesce misses,** so one request per key reaches the database. A popular restaurant at 19.00 is a hot key.
2. **Jitter TTLs and refresh early,** so that menus cached together do not expire together.
3. **Cache “not found” and errors** for a few seconds, and never treat an error as a reason to delete a key.
4. **Cap the queries the cache layer may send,** at a rate the database is tested to survive. Beyond that, serve stale data or shed requests. Raise the cap in steps while the cache fills.
5. **Replace cache nodes one at a time, warmed, away from the dinner peak.**

**Eviction.** LRU suits menus, because popularity moves with the time of day. If a nightly job reads every menu, let it bypass the cache, or it will flush the popular ones.

**The trade-off.** Customers in the far region lose vouchers and new orders during a cut, and may see an old menu price that checkout corrects. In exchange, no voucher is spent twice and browsing survives. Refusing orders is expensive for this business, so the next step would be to give each city a home region that leads its own orders.`,
    rubric: [
      {
        id: 'per-operation',
        criterion:
          'States a tolerated staleness for each of the five operations, rather than one level for the whole system.',
        points: 2,
      },
      {
        id: 'voucher',
        criterion:
          'Puts the voucher behind a leader or conditional write, and refuses it during the partition.',
        points: 2,
      },
      {
        id: 'own-order',
        criterion:
          'Gives users read-your-writes on their own order, with a mechanism such as a log position or a leader read.',
        points: 1,
      },
      {
        id: 'hit-rate',
        criterion:
          'Derives the 80% hit rate from 40,000 and 8,000, and concludes that a cold cache is an outage.',
        points: 2,
      },
      {
        id: 'cold-cache',
        criterion:
          'Protects the database with coalesced misses, jitter or early refresh, and a cap or load shedding while the cache fills.',
        points: 2,
      },
      {
        id: 'trade-off',
        criterion:
          'Names what users lose during a partition, and the latency paid in normal running.',
        points: 1,
      },
    ],
  },
} satisfies Quiz;
