import type { Quiz } from '../../../src/data/schemas';

export default {
  lesson: 'acid-isolation-levels',
  q1: {
    prompt:
      'A wallet service on PostgreSQL debits a balance by reading it, checking it covers the payment, then writing the new balance. Under load, a few debits a day vanish. One engineer proposes running every transaction at serializable; another proposes `UPDATE wallets SET balance = balance - $1 WHERE id = $2 AND balance >= $1`. What is the main trade-off between them?',
    options: [
      {
        id: 'A',
        text: 'Both stop the lost debit. Serializable does it for every race at once, but every transaction then needs code that retries on `40001`, and pays for conflict monitoring. The conditional update fixes this race at the default level with no retries, but only this one.',
        correct: true,
        why: 'The vanishing debits are lost updates. At read committed, PostgreSQL makes the second `UPDATE` wait, then re-checks its `WHERE` clause against the updated row, so the conditional update is safe without raising the level. Serializable also prevents it, but by rolling a transaction back, so the application must retry whole transactions, and side effects inside them must be safe to repeat.',
      },
      {
        id: 'B',
        text: 'Serializable is slower because its read locks block writers.',
        correct: false,
        why: 'PostgreSQL’s serializable level is built on snapshots: reads take no blocking locks, and the docs say its monitoring adds no blocking beyond repeatable read (the one exception is a `SERIALIZABLE READ ONLY DEFERRABLE` transaction, which waits for a safe snapshot before it starts). Its cost is aborted transactions and retries, not waiting.',
      },
      {
        id: 'C',
        text: 'The conditional update is unsafe at read committed, because the second transaction checks a stale balance.',
        correct: false,
        why: 'At read committed, an `UPDATE` that finds its row changed by a transaction that has since committed re-evaluates its `WHERE` clause against the new version. If the balance no longer covers the payment, it updates nothing.',
      },
      {
        id: 'D',
        text: 'Serializable would not help: it only prevents phantom reads.',
        correct: false,
        why: 'Serializable prevents every serialization anomaly, including lost updates and write skew. In PostgreSQL it does so by rolling one of the conflicting transactions back with error `40001`.',
      },
    ],
  },
  q2: {
    prompt:
      'A hotel booking service moves from MySQL (InnoDB, repeatable read) to PostgreSQL, keeping repeatable read. Since the move, busy evenings bring bursts of `could not serialize access due to concurrent update` errors, and guests see “Something went wrong”. On MySQL there were no such errors, but a nightly check found a few rooms booked twice each week. What is going on, and what do you do?',
    modelAnswer: `**What is going on.** The two engines mean different things by repeatable read. PostgreSQL’s is snapshot isolation: when a transaction tries to update a row that another transaction changed and committed after its snapshot, it is rolled back with a serialization failure, error \`40001\`. InnoDB’s repeatable read reads from a snapshot but writes to the latest committed row without an error, so a read-then-write in application code could silently overwrite another booking’s change. The rooms booked twice on MySQL were probably those races getting through. PostgreSQL is now refusing them, and the application was never written to handle a refusal.

**What to do.**

1. **Don’t switch back to read committed to make the errors go away;** that would bring the double bookings back.
2. **Retry whole transactions on \`40001\`** (and on deadlock errors) in one generic place: re-run the reads too, cap attempts, add backoff with jitter. PostgreSQL’s docs say applications at this level must be prepared to do this.
3. **Make the retry safe:** confirmation emails and payment calls happen after commit, or carry an idempotency key, so a retried booking does not email or charge twice.
4. **Make double booking impossible by construction:** a unique constraint on room and night, or a conditional \`UPDATE … WHERE available\`, which also reduces conflicts.
5. **Watch the rate of \`40001\` errors** per endpoint; a spike points at a hot row or a transaction that does too much.`,
    rubric: [
      {
        id: 'semantics',
        criterion:
          'Explains that PostgreSQL’s repeatable read aborts the second writer while InnoDB’s lets it write over the latest row',
        points: 2,
      },
      {
        id: 'double-booking',
        criterion:
          'Connects the MySQL double bookings to the races PostgreSQL now refuses, and does not lower the isolation level',
        points: 1,
      },
      {
        id: 'retry',
        criterion:
          'Retries whole transactions generically on `40001`, with a cap and backoff, and keeps side effects safe to repeat',
        points: 1,
      },
      {
        id: 'constraint',
        criterion:
          'Adds a constraint or conditional write that makes double booking impossible regardless of level',
        points: 1,
      },
    ],
  },
  q3: {
    prompt:
      'A team expenses tool on PostgreSQL must enforce: “a team’s approved expenses this month never exceed its budget.” Many managers approve expenses at the same time, each approval changing a different expense row. How do you enforce the rule? Compare isolation levels, locks and data-model changes, and say what the user sees under contention.',
    modelAnswer: `**Name the race first.** Each approval reads the team’s approved total, checks there is room, and marks its own expense approved. Two approvals change different rows, so row locks never conflict: this is write skew. Read committed and repeatable read (snapshot isolation) both let two approvals through that together exceed the budget.

**Options.**

- **Serializable, with retries.** PostgreSQL detects the read-write pattern and rolls one approval back with \`40001\`; the retry sees the new total and refuses. Correct, but every write path needs retry code, and the rule depends on everyone using serializable.
- **Lock the budget row.** Start each approval with \`SELECT … FROM team_budgets WHERE team_id = $1 FOR UPDATE\`, then sum and approve. Approvals for one team queue; other teams are unaffected. Works at read committed, but only if every code path remembers the lock.
- **Put the rule in one row (my choice).** Keep \`approved_total\` on the team’s budget row and approve with one conditional update in the same transaction as the expense’s status change: \`UPDATE team_budgets SET approved_total = approved_total + $amount WHERE team_id = $1 AND approved_total + $amount <= budget\`. Zero rows updated means over budget. Add \`CHECK (approved_total <= budget)\` as a backstop. The conflict is now on one row, which every isolation level handles.

**Under contention.** Approvals for the same team wait briefly on that row’s lock; that is acceptable because approvals per team are few. The manager who loses sees a clear “over budget” message, not an error. Each approval request carries an idempotency key, so a double-click or a client retry cannot approve twice.`,
    rubric: [
      {
        id: 'write-skew',
        criterion:
          'Identifies the race as write skew and explains why row locks and snapshot isolation do not stop it',
        points: 2,
      },
      {
        id: 'options',
        criterion:
          'Compares at least two of: serializable with retries, an explicit lock, a single-row conditional update',
        points: 1,
      },
      {
        id: 'backstop',
        criterion:
          'Adds a constraint or puts the rule in one row so it holds whatever level a code path uses',
        points: 1,
      },
      {
        id: 'user',
        criterion:
          'Describes contention and what the user sees, and makes approval requests idempotent',
        points: 1,
      },
    ],
  },
} satisfies Quiz;
