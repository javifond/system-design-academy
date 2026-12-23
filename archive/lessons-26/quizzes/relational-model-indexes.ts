import type { Quiz } from '../../../src/data/schemas';

export default {
  lesson: 'relational-model-indexes',
  q1: {
    prompt:
      'A `payments` table in PostgreSQL takes 5,000 inserts and 20,000 status updates a second; each update also sets `updated_at`. A teammate proposes indexes on `status`, on `updated_at` and on `(merchant_id, created_at)` to speed up three dashboard queries that run a few times a minute. What is the main trade-off?',
    options: [
      {
        id: 'A',
        text: 'Every insert and update must now maintain three more indexes, and indexing `status` and `updated_at`, which change on every update, stops those updates from being cheap heap-only tuple updates. The hot write path slows down to help queries that run a few times a minute.',
        correct: true,
        why: 'PostgreSQL’s docs say an index adds overhead to every data change and can prevent heap-only tuple updates. An update qualifies only if it changes no indexed column, so indexing columns that every update touches makes every update write to every index. Better: index only what the dashboards need, such as `(merchant_id, created_at)`, or serve them from a replica or a summary table.',
      },
      {
        id: 'B',
        text: 'No real trade-off: indexes only cost disk space.',
        correct: false,
        why: 'They also cost write time. The database keeps each index in step with the table on every insert, update and delete; at 25,000 writes a second that is the main cost.',
      },
      {
        id: 'C',
        text: 'Reads get slower, because the planner has more indexes to consider.',
        correct: false,
        why: 'Planning with a few more indexes costs very little. The queries these indexes serve get faster; it is the writes that pay.',
      },
      {
        id: 'D',
        text: 'The table is locked against writes for as long as the indexes exist.',
        correct: false,
        why: 'A plain `CREATE INDEX` locks out writes only while it builds, and `CREATE INDEX CONCURRENTLY` avoids even that. Once built, an index blocks nothing; it just adds work to every write.',
      },
    ],
  },
  q2: {
    prompt:
      'A nightly job bulk-loads yesterday’s data into `events` and rebuilds its indexes. Since last night, the `GET /accounts/{id}/events` endpoint has gone from 30 ms to 3 s at p99 and the database’s processor is pinned. Nobody changed the query. `EXPLAIN` shows a sequential scan of `events` and estimates the table at 200,000 rows; it holds 40 million. An index on `(account_id, created_at)` is listed on the table. What went wrong, and what do you do first?',
    modelAnswer: `**What went wrong.** The planner is choosing a plan from statistics that describe yesterday’s table. After the bulk load and rebuild, nothing has refreshed them yet, so it believes \`events\` is small and that scanning it whole is cheap. The index exists, but the planner does not think it is worth using. A second possibility to rule out: if the rebuild used \`CREATE INDEX CONCURRENTLY\` and failed, the index may be marked \`INVALID\`, which means it is ignored for queries but still maintained on every write.

**What to do first.**

1. **Refresh the statistics:** run \`ANALYZE events\`, then re-run \`EXPLAIN\` and confirm the plan uses the index and that estimated rows are close to actual rows (\`EXPLAIN ANALYZE\` is safe here: it is a read).
2. **Check the index is valid.** If it is marked \`INVALID\`, drop it and rebuild it concurrently, or use \`REINDEX INDEX CONCURRENTLY\`.
3. **Stop it happening again:** make the job run \`ANALYZE\` on every table it loads or reindexes, before traffic depends on it.
4. **Detect it sooner:** alert on query latency per endpoint and on sequential scans of large tables, and keep a known-good plan for the critical queries to compare against.`,
    rubric: [
      {
        id: 'stats',
        criterion:
          'Identifies stale planner statistics after the bulk load as the cause, from the estimate-versus-actual gap',
        points: 2,
      },
      {
        id: 'analyze',
        criterion:
          'Runs `ANALYZE` first and confirms the new plan with `EXPLAIN` or `EXPLAIN ANALYZE`',
        points: 1,
      },
      {
        id: 'invalid',
        criterion:
          'Checks whether the rebuilt index is valid, and knows an invalid index is ignored but still maintained',
        points: 1,
      },
      {
        id: 'prevent',
        criterion:
          'Makes the job refresh statistics and adds monitoring for plan or latency regressions',
        points: 1,
      },
    ],
  },
  q3: {
    prompt:
      'Design the indexes for a support tool on PostgreSQL 19 with 50 million tickets, 95% of them closed. Agents list open tickets for their team, filtered by status, newest update first, and page through them. Customers list their own tickets by creation date. Every change to a ticket sets `updated_at`, and tickets change often. What do you index, what do you leave out, and what does it cost?',
    modelAnswer: `**Agents’ queue.** A multicolumn index that matches the query: equality columns first, then the sort, then a tiebreaker for paging, as a partial index over open tickets only:

\`CREATE INDEX CONCURRENTLY tickets_team_queue ON tickets (team_id, status, updated_at, id) WHERE status <> 'closed';\`

Leaving out the 95% of tickets that are closed keeps the index a small fraction of the table. Page with a keyset cursor on \`(updated_at, id)\`, not \`OFFSET\`, so deep pages cost the same as the first.

**Customers’ list.** \`(customer_id, created_at, id)\`, with the same keyset paging. Add \`INCLUDE\` columns only for the few fields the list shows, and only if \`EXPLAIN\` shows index-only scans actually happening; on a table that changes this often the visibility map may rarely help.

**What I leave out.** No single-column index on \`status\` (few distinct values, and the partial index covers the real query) and none on \`updated_at\` alone.

**The cost, said out loud.** \`updated_at\` changes on every update and is now indexed, so no ticket update can be a heap-only tuple update: every update writes new entries to every index. I accept that for the agents’ queue, the tool’s main screen, and keep the index count low to limit it. Build every index with \`CONCURRENTLY\`, check it is valid, and watch write latency and index size after each one.`,
    rubric: [
      {
        id: 'shape',
        criterion: 'Orders columns as equality, then sort, then a tiebreaker, matching each query',
        points: 2,
      },
      {
        id: 'partial-or-small',
        criterion:
          'Keeps indexes small, for example a partial index on open tickets, and avoids low-value single-column indexes',
        points: 1,
      },
      {
        id: 'paging',
        criterion: 'Uses keyset pagination instead of `OFFSET`',
        points: 1,
      },
      {
        id: 'write-cost',
        criterion:
          'Names the write cost, including that indexing `updated_at` rules out heap-only tuple updates',
        points: 1,
      },
      {
        id: 'rollout',
        criterion:
          'Builds indexes concurrently and verifies them with `EXPLAIN` and validity checks',
        points: 1,
      },
    ],
  },
} satisfies Quiz;
