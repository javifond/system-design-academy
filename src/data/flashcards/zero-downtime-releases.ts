import type { Flashcard } from '../schemas';

const lesson = 'zero-downtime-releases';

export default [
  {
    id: 'd5-mixture',
    lesson,
    front: 'What is true during every release without a stop, and what follows?',
    back: 'Old and new code run at the same time, on the same data. So each change to data or an interface must suit both, and going back is the same mixture again.',
    kind: 'concept',
  },
  {
    id: 'd5-rolling-blue-green',
    lesson,
    front: 'Rolling update vs blue-green?',
    back: 'Rolling: few extra machines, and going back takes minutes. Blue-green: twice the machines, and traffic goes back in seconds. Both usually share one database, so neither makes a schema change safe.',
    kind: 'trade-off',
  },
  {
    id: 'd5-surge',
    lesson,
    front:
      'Ten copies with the Kubernetes defaults: how few are ready, and how many exist, at worst?',
    back: 'Eight ready and thirteen in all, without those shutting down. Both settings are 25%: `maxSurge` rounds 2.5 up to 3, and `maxUnavailable` rounds it down to 2.',
    kind: 'number',
  },
  {
    id: 'd5-probes',
    lesson,
    front:
      'Readiness vs liveness: what does a “no” cause, and what should neither check carelessly?',
    back: 'Readiness: no traffic, but it keeps running. Liveness: a restart. A dependency that all copies share can take them all out at once, and never belongs in liveness.',
    kind: 'concept',
  },
  {
    id: 'd5-shutdown',
    lesson,
    front: 'Why sleep for a few seconds in `preStop`?',
    back: 'Stopping the process and telling the rest of the system begin at the same time. For a moment, requests still arrive. The sleep counts towards the grace period, 30 seconds by default.',
    kind: 'concept',
  },
  {
    id: 'd5-expand-contract',
    lesson,
    front: 'Rename a column without a stop: which steps?',
    back: 'Add the new column. Write both. Copy old rows in batches. Forbid nulls. Read the new one. Let the old one be empty. Write only the new one. Drop the old one.',
    kind: 'concept',
  },
  {
    id: 'd5-lock-queue',
    lesson,
    front: 'How can an `ALTER TABLE` that takes a millisecond stop all reads for minutes?',
    back: 'It waits for a long query, and every new query waits behind it. Set a short `lock_timeout` and try again.',
    kind: 'concept',
  },
  {
    id: 'd5-not-valid',
    lesson,
    front: 'What do `NOT VALID` and `VALIDATE CONSTRAINT` buy you?',
    back: 'The rule applies to new rows at once, with a short lock. The old rows are checked later, while reads and writes go on. For not-null, directly since PostgreSQL 18. Before that, through a `CHECK`.',
    kind: 'trade-off',
  },
  {
    id: 'd5-invalid-index',
    lesson,
    front: '`CREATE INDEX CONCURRENTLY` failed. What is left, and what is the trap?',
    back: 'An invalid index: no query uses it, and it can still slow writes. With `IF NOT EXISTS`, the next attempt sees the name and skips the work. Drop it, build again, and check `indisvalid`.',
    kind: 'concept',
  },
] satisfies Flashcard[];
