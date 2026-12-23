import type { Flashcard } from '../../schemas';

const lesson = 'storage-and-transactions';

export default [
  {
    id: 'l11-acid',
    lesson,
    front: 'What does each letter of ACID promise?',
    back: 'Atomicity: all of the transaction or none. Consistency: it leaves the data within the rules. Isolation: concurrent transactions don’t see each other’s work in progress. Durability: once committed, it survives a crash.',
    kind: 'concept',
  },
  {
    id: 'l11-atomicity-isolation',
    lesson,
    front: 'Atomicity vs isolation: which one stops a lost update?',
    back: 'Isolation. Atomicity is about failure halfway through one transaction; isolation is about two transactions running at once. Two perfectly atomic transactions can still overwrite each other’s change.',
    kind: 'trade-off',
  },
  {
    id: 'l11-anomalies',
    lesson,
    front: 'Name the five classic anomalies.',
    back: 'Dirty read (seeing uncommitted data), non-repeatable read (a row changes between reads), phantom (the set of matching rows changes), lost update (one write overwrites another based on a stale read), write skew (two writes to different rows break a rule together).',
    kind: 'concept',
  },
  {
    id: 'l11-pg-default',
    lesson,
    front: 'PostgreSQL: default level, and what read uncommitted does?',
    back: 'Read committed is the default, with a fresh snapshot per statement. Read uncommitted behaves exactly like read committed: PostgreSQL implements only three distinct levels.',
    kind: 'concept',
  },
  {
    id: 'l11-pg-rr',
    lesson,
    front: 'What is PostgreSQL’s repeatable read, and when does it fail?',
    back: 'Snapshot isolation: one snapshot from the first statement. If it updates a row another transaction changed and committed since, it fails with “could not serialize access due to concurrent update” (`40001`). Retry the whole transaction. It still allows write skew.',
    kind: 'concept',
  },
  {
    id: 'l11-pg-serializable',
    lesson,
    front: 'How does PostgreSQL’s serializable level work?',
    back: 'Serializable snapshot isolation: repeatable read plus monitoring for read-write patterns that no serial order could produce. It rolls one transaction back with `40001`. No extra blocking, except that a `READ ONLY DEFERRABLE` transaction can wait for a safe snapshot; the cost is retries and some false positives.',
    kind: 'concept',
  },
  {
    id: 'l11-innodb',
    lesson,
    front: 'InnoDB’s default level, and its trap?',
    back: 'Repeatable read. Plain reads use the snapshot from the first read, but writes and locking reads act on the latest committed rows. A plain read followed by a write is not protected: use `SELECT … FOR UPDATE`.',
    kind: 'concept',
  },
  {
    id: 'l11-oracle',
    lesson,
    front: 'Which isolation levels does Oracle offer?',
    back: 'Read committed (the default) and serializable, plus read-only mode. A serializable transaction that updates a row changed and committed after it began gets `ORA-08177`. Oracle never permits dirty reads.',
    kind: 'concept',
  },
  {
    id: 'l11-lost-update-fixes',
    lesson,
    front: 'Four ways to stop a lost update, cheapest first?',
    back: 'An atomic or conditional `UPDATE` (`SET n = n + 1 WHERE …`); a lock with `SELECT … FOR UPDATE`; an optimistic version check (`WHERE version = $2`, retry if no row changed); or a stricter level with retries on `40001`.',
    kind: 'concept',
  },
  {
    id: 'l11-pessimistic-optimistic',
    lesson,
    front: 'Pessimistic vs optimistic concurrency: when each?',
    back: 'Pessimistic (lock first) for short transactions on contended rows, such as stock. Optimistic (check a version at write time) for rare conflicts and edits that span a user’s think time, like `If-Match` in Lesson 3.',
    kind: 'trade-off',
  },
  {
    id: 'l11-write-skew',
    lesson,
    front: 'Why don’t row locks stop write skew, and what does?',
    back: 'The two transactions write different rows, so their write locks never conflict. Use serializable with retries, lock the rows you read with `FOR UPDATE`, or move the rule into one row or a constraint.',
    kind: 'trade-off',
  },
  {
    id: 'l11-retry',
    lesson,
    front: 'How do you retry a failed transaction safely?',
    back: 'Retry the whole transaction, reads included, in one generic place; cap attempts with backoff and jitter; and keep side effects (emails, payments) after commit or behind idempotency keys so a retry does not repeat them.',
    kind: 'concept',
  },
] satisfies Flashcard[];
