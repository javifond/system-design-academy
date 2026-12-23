import type { Quiz } from '../schemas';

export default {
  lesson: 'storage-and-transactions',
  q1: {
    prompt:
      'A clinic’s rota runs on PostgreSQL at repeatable read. The rule is “at least one doctor on call per shift”. Going off call counts the doctors on call for the shift, checks there are two or more, then updates the doctor’s own row. Twice this month a shift ended up with nobody. Which change fixes it at the lowest cost?',
    options: [
      {
        id: 'A',
        text: 'Retry on `40001`: repeatable read already rejects one of the two transactions, and the application is swallowing the error.',
        correct: false,
        why: 'Repeatable read fails only when two transactions change the same row. Here each doctor changes their own row, so both commit and there is no error to retry. Snapshot isolation allows this anomaly, write skew.',
      },
      {
        id: 'B',
        text: 'Add a `version` column to each doctor’s row and check it in the `UPDATE`.',
        correct: false,
        why: 'A version check finds a change to the row you are writing. Nobody else touched this doctor’s row, so the version matches and both updates go through. It fixes lost updates, not rules that span rows.',
      },
      {
        id: 'C',
        text: 'Drop to read committed, so that each statement sees the latest committed data and the count is always current.',
        correct: false,
        why: 'A fresher count is still a count taken before the other transaction commits. Both can still read two, and both can still sign off. A weaker level never closes a race.',
      },
      {
        id: 'D',
        text: 'Run this one transaction at serializable and retry it on `40001`.',
        correct: true,
        why: 'PostgreSQL’s serializable watches for exactly this read-write pattern and rolls one transaction back; the retry sees one doctor and refuses. All transactions that touch the rule must use the level, but the rest of the application need not. Locking the shift’s on-call rows with `FOR UPDATE` before counting is the other fair answer.',
      },
    ],
  },
  q2: {
    prompt:
      'A delivery company keeps jobs in PostgreSQL. To speed up a dashboard, someone added indexes on `status` and on `updated_at` last Tuesday, and since then job updates, each of which sets both columns, have been twice as slow. On Sunday a bulk import tripled the table. Since Monday the drivers’ page, “my jobs, newest first, page 40”, has gone from 80 ms to 6 s, although the index on `(driver_id, created_at)` still exists. A colleague wants to move jobs to DynamoDB. What is going on, how do you prove it, and what do you do, in what order?',
    modelAnswer: `**What is going on.** There are two separate problems, and neither is the engine.

- **Slow updates (since Tuesday).** Every job update changes \`status\` and \`updated_at\`. Before Tuesday no index covered those columns, so an update could take the heap-only path and write no index entries. Now every update writes to the table’s indexes.
- **Slow page (since Monday).** The query and the index did not change, but the data did. After the import, the planner’s statistics probably describe the old table, so it picks a bad plan. The page was also fragile already: page 40 with \`OFFSET\` computes and discards 39 pages of rows.

**Prove it.** Run \`EXPLAIN ANALYZE\` on the drivers’ query (a read, so it is safe) with a real driver’s id. Look for a sequential scan and a large gap between estimated and actual rows. Check that the index is valid, in case someone rebuilt it concurrently and the build failed. For the writes, compare the share of heap-only updates before and after Tuesday, and see how often the two new indexes are used.

**What to do, in order.**

1. **Run \`ANALYZE\` on the table.** It is quick and safe, and probably restores the page. Compare the plan again.
2. **Drop the two new indexes,** unless the dashboard really needs them. An index on \`status\` serves few queries well: it has a handful of values. Give the dashboard a small summary table, or a narrower index that matches its query, and accept slightly old numbers.
3. **Replace \`OFFSET\` with a keyset cursor** on \`(created_at, id)\`, with \`id\` added to the index as a tiebreaker, built with \`CREATE INDEX CONCURRENTLY\`.
4. **Make it stick.** Add \`ANALYZE\` to the import job, and alert on query time and on update time after each index change.

**DynamoDB?** Not for this. It would not fix a stale plan or an unneeded index, and it brings its own index lag, key design and migration. Jobs are core data whose questions still change. Come back to it if writes outgrow one machine and the access patterns are few and settled.`,
    rubric: [
      {
        id: 'writes',
        criterion:
          'Explains the slow updates: indexes on columns that change every time end heap-only updates and add index writes.',
        points: 2,
      },
      {
        id: 'statistics',
        criterion:
          'Suspects stale statistics after the bulk import, and proves it by comparing estimated with actual rows.',
        points: 2,
      },
      {
        id: 'order',
        criterion:
          'Starts with the cheap, reversible fix (`ANALYZE`), then removes or narrows the new indexes.',
        points: 2,
      },
      {
        id: 'keyset',
        criterion:
          'Replaces deep `OFFSET` paging with a keyset cursor, and builds the index concurrently.',
        points: 1,
      },
      {
        id: 'engine',
        criterion:
          'Rejects the move with reasons: the causes are not the engine, and the new store has costs of its own.',
        points: 1,
      },
    ],
  },
  q3: {
    prompt:
      'Design the storage for a gift-card product. Shops sell cards, customers spend them in part, and a card’s balance must never go below zero or be spent twice. Every balance check, purchase and failed attempt is also logged: about 15,000 log events a second at peak, kept for a year, read by card and time when a customer complains. Choose the stores, keys and indexes, say how you protect the balance, and name what you give up.',
    modelAnswer: `**Two workloads, two sets of rules.** Balances have an invariant and modest traffic. Log events have no invariant, a high write rate and an expiry date. Deciding them together would give one of them the wrong store.

**Balances: a relational database.**

- \`cards(id, balance_cents, …)\` with \`CHECK (balance_cents >= 0)\`, and \`card_transactions(id, card_id, amount_cents, idempotency_key, created_at)\` with a unique constraint on \`(card_id, idempotency_key)\`.
- Spending is one short transaction: insert the transaction row, then \`UPDATE cards SET balance_cents = balance_cents - $1 WHERE id = $2 AND balance_cents >= $1\`. If no row changes, roll back and decline. The condition is checked against the latest row, so read committed is enough. The rule lives in one row, so there is no write skew to worry about.
- The unique key turns a retried request into the first request’s answer, not a second charge.
- One index on \`(card_id, created_at, id)\` serves the card’s history, paged by keyset. Do not index columns that change on every write.

**Log events: size them first.** At 15,000 a second and, say, 300 bytes each, the peak is 4.5 MB a second. If the average is a third of that, it is about 130 GB a day and 47 TB a year before replication and compression. It is append-only, read by one key and a time range, and expired by age.

- **Option 1: a wide-column store.** Partition key \`(card_id, month)\`, clustering key \`(event_time, event_id)\`, newest first, with time-window compaction and a one-year expiry. The bucket bounds a card that is used every day. Watch for hot partitions, for example one card being attacked by a script: rate-limit per card, or add a suffix.
- **Option 2: a separate PostgreSQL cluster partitioned by time,** with one index on card and time. Dropping a partition expires it cheaply. The team already runs it, but 47 TB is a lot for one machine.
- At this size and retention I would choose option 1, as a managed service if the team has never run one. With 30 days of retention I would choose option 2.

**Between the two.** The balance never depends on the log. If a log write fails, the purchase still succeeds, and the \`card_transactions\` table stays the record that matters for money. Anything needed for a dispute about money belongs there, not in the log.

**What I give up.** A second system to back up, monitor and be on call for; the freedom to ask the log new questions without a new table; and the last moments of log events in a crash. Also, one very busy card is processed one purchase at a time, which is what a correct balance requires.`,
    rubric: [
      {
        id: 'split',
        criterion:
          'Separates balances (invariant) from log events (write rate, expiry), with a reason.',
        points: 2,
      },
      {
        id: 'invariant',
        criterion:
          'Protects the balance with an atomic conditional update, or an equivalent lock or version check, plus a constraint.',
        points: 2,
      },
      {
        id: 'idempotency',
        criterion:
          'Stops a retried purchase from charging twice, with a unique key in the same transaction.',
        points: 1,
      },
      {
        id: 'keys',
        criterion:
          'Derives the log’s keys from “by card and time”, and bounds partitions with a time bucket.',
        points: 2,
      },
      {
        id: 'numbers',
        criterion: 'Estimates volume, and uses it with the team’s experience to choose the engine.',
        points: 1,
      },
      {
        id: 'trade-off',
        criterion:
          'Names what is given up: a second system to run, flexible queries on the log, or serial spending per card.',
        points: 1,
      },
    ],
  },
} satisfies Quiz;
