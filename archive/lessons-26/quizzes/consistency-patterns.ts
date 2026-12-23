import type { Quiz } from '../../../src/data/schemas';

export default {
  lesson: 'consistency-patterns',
  q1: {
    prompt:
      'A Dynamo-style store keeps every item on N = 3 replicas. The team wants reads to see the latest acknowledged write, and the store to keep accepting both reads and writes when any one replica is down. Which write and read quorums (W and R) fit, and what do they cost?',
    options: [
      {
        id: 'A',
        text: 'W = 2 and R = 2.',
        correct: true,
        why: '2 + 2 > 3, so every read set overlaps every write set and meets at least one copy of the latest acknowledged write, as long as the quorum is strict. With one replica down, two remain for both reads and writes. The cost: both paths wait for the second-fastest replica, and concurrent writes still need versions to resolve.',
      },
      {
        id: 'B',
        text: 'W = 1 and R = 1.',
        correct: false,
        why: 'Fastest and most available, but 1 + 1 is not more than 3: a read can hit a replica the write never reached, and an acknowledged write may live on one replica only until it spreads.',
      },
      {
        id: 'C',
        text: 'W = 3 and R = 1.',
        correct: false,
        why: 'Reads are fresh and fast, but every write needs all three replicas, so one replica down stops all writes, which breaks the availability requirement.',
      },
      {
        id: 'D',
        text: 'W = 1 and R = 3.',
        correct: false,
        why: 'Overlap holds and writes are fast, but every read needs all three replicas, so one replica down stops all reads. An acknowledged write can also sit on a single replica until it spreads.',
      },
    ],
  },
  q2: {
    prompt:
      'A to-do app replicates between two regions; both accept writes, and concurrent writes to an item are settled by last writer wins. Two complaints: (1) a user ticks an item off on the phone and, a second later, renames it on the laptop; afterwards the item is renamed but not ticked, or ticked but with the old name; (2) after a regional failover last week, items users had deleted minutes earlier came back. What is happening, and what do you change?',
    modelAnswer: `**What is happening.**

1. **Last writer wins on whole items.** Phone and laptop each wrote the whole item, from their own copy, to different regions. Both writes succeeded; replication then kept the one with the later timestamp and dropped the other, silently. Which change survives depends on timing, not on what the user meant.
2. **Asynchronous replication and failover.** The deletes were acknowledged in the first region but had not reached the second when it failed over. The second region never saw them, so the items are still there; when the first region returns, its replicas reconcile with whatever rule applies, and the deletes may or may not win.

**What to change.**

1. **Write fields, not whole items:** send only the changed attribute, so a tick and a rename touch different fields and both survive.
2. **Detect conflicts instead of hiding them:** version each item and make writes conditional, with all of one user’s writes going to a home region so the condition is checked in one place.
3. **Merge where both sides should win:** for lists and fields edited concurrently, use a merging data type (a set that records adds and removes) rather than last writer wins.
4. **Decide what a failover may lose:** if lost deletes are unacceptable, replicate those writes synchronously or with strong multi-region consistency, and accept the latency; otherwise, record the loss window and reconcile after failback.`,
    rubric: [
      {
        id: 'lww',
        criterion:
          'Explains complaint 1 as last writer wins discarding one of two concurrent whole-item writes',
        points: 2,
      },
      {
        id: 'failover',
        criterion:
          'Explains complaint 2 as deletes acknowledged in one region but not yet replicated when the other took over',
        points: 1,
      },
      {
        id: 'fields-versions',
        criterion:
          'Fixes with field-level writes and versioned, conditional writes routed to a home region',
        points: 1,
      },
      {
        id: 'merge-or-sync',
        criterion:
          'Uses merging data types where both edits should win, or synchronous replication for writes that must survive failover',
        points: 1,
      },
    ],
  },
  q3: {
    prompt:
      'A social app has five features: like counts on posts; editing your own profile; choosing a unique username at sign-up; the order of messages in a private conversation; and a balance of in-app credits that users spend. For each, choose the weakest consistency model it can live with, say what a user would see if it were weaker, and name the mechanism you would use.',
    modelAnswer: `**Like counts: eventual.** Being off by a few for a few seconds harms nobody. Count with a merging counter or in batches; read from any replica or a cache.

**Your own profile: read-your-writes (session).** If weaker, you save a new bio, the page reloads from a stale replica, and it looks as if the save failed. Route a user’s own reads to the leader or home region for a while after a write, or read from a replica that has caught up past the write’s log position. Other users may see the change a moment later.

**Unique username: linearizable.** If weaker, two people can claim the same name in different places at the same time. Use a single leader with a unique constraint, or a conditional write ("insert if absent") against one authoritative copy, not a quorum or last-writer-wins store.

**Message order in a conversation: causal, per conversation.** If weaker, a reply can appear before the message it answers. Give each conversation one owner that assigns sequence numbers, and have clients show messages in sequence order and wait for gaps.

**Credit balance: linearizable, with transactions.** If weaker, a user can spend the same credits twice from two devices. Keep balances on a single leader, update with a transaction or a conditional decrement, and make spends idempotent.`,
    rubric: [
      {
        id: 'eventual',
        criterion: 'Chooses eventual consistency for like counts and justifies it',
        points: 1,
      },
      {
        id: 'session',
        criterion:
          'Chooses read-your-writes for the own profile, with a concrete mechanism (leader reads, log position or home region)',
        points: 1,
      },
      {
        id: 'strong',
        criterion:
          'Chooses linearizable for usernames and credits, using a single leader, unique constraint, conditional write or transaction',
        points: 2,
      },
      {
        id: 'causal',
        criterion:
          'Chooses causal ordering for conversations, with per-conversation sequence numbers or an equivalent',
        points: 1,
      },
    ],
  },
} satisfies Quiz;
