import type { Flashcard } from '../../schemas';

const lesson = 'replication-and-sharding';

export default [
  {
    id: 'l14-why',
    lesson,
    front: 'Three reasons to replicate a database, and one thing replication is not?',
    back: 'Read scale, availability (a copy ready to take over) and locality (copies near users). It is not a backup: a mistaken delete reaches every follower as fast as any other change.',
    kind: 'concept',
  },
  {
    id: 'l14-physical-logical',
    lesson,
    front: 'Physical vs logical replication?',
    back: 'Physical ships the storage engine’s log, block by block: an exact copy of the whole server, same major version. Logical ships row changes by key: some tables, across versions, and can feed other systems.',
    kind: 'trade-off',
  },
  {
    id: 'l14-async',
    lesson,
    front: 'What does asynchronous replication risk?',
    back: 'The leader answers before any follower has the change. If it crashes, a promoted follower can be missing writes the client was told were committed.',
    kind: 'concept',
  },
  {
    id: 'l14-semisync',
    lesson,
    front: 'MySQL semi-sync: what does the replica acknowledge, and what happens if none does?',
    back: 'That it has received the change and flushed it to its relay log, not that it has applied it. With no acknowledgement within `rpl_semi_sync_source_timeout` (10 s by default), the source reverts to async.',
    kind: 'number',
  },
  {
    id: 'l14-pg-levels',
    lesson,
    front: 'PostgreSQL `synchronous_commit`: `remote_write`, `on`, `remote_apply`?',
    back: '`remote_write`: the standby has written it to its file system. `on` (default): flushed to durable storage. `remote_apply`: also applied, so it is visible to queries on the standby.',
    kind: 'concept',
  },
  {
    id: 'l14-sync-cost',
    lesson,
    front: 'What does synchronous replication cost?',
    back: 'A round trip and a remote flush on every commit, and availability: if the synchronous standby stops answering, commits wait. A quorum such as `ANY 1 (s1, s2)` softens it.',
    kind: 'trade-off',
  },
  {
    id: 'l14-kafka',
    lesson,
    front: 'Kafka `acks=all` with `min.insync.replicas`?',
    back: 'A write waits for every in-sync replica, and the partition refuses writes when fewer replicas than the minimum are in sync: consistency over availability, as Kafka’s docs say.',
    kind: 'trade-off',
  },
  {
    id: 'l14-aurora',
    lesson,
    front: 'Amazon Aurora’s storage quorum?',
    back: 'Six copies across three availability zones; a write needs four, a read three. It keeps accepting writes after losing a whole zone.',
    kind: 'number',
  },
  {
    id: 'l14-stale-fixes',
    lesson,
    front: 'Two ways to give read-your-writes on top of read replicas?',
    back: 'Send the writer’s reads to the leader for a while after a write, or remember the leader’s log position after the write and read from a replica only once it has replayed past it.',
    kind: 'concept',
  },
  {
    id: 'l14-monotonic',
    lesson,
    front: 'Why do comments flicker when reads hit several replicas, and the fix?',
    back: 'Replicas lag by different amounts, so a later read can see an older state: a monotonic reads violation. Pin each session to one replica.',
    kind: 'concept',
  },
  {
    id: 'l14-split-brain',
    lesson,
    front: 'Split brain, and how to prevent it?',
    back: 'An old leader that was only unreachable comes back and keeps accepting writes beside the new one. Fence it: cut it off from network or storage, or reject writes from an old leadership term.',
    kind: 'concept',
  },
  {
    id: 'l14-slots',
    lesson,
    front: 'How can a replica fill the leader’s disk?',
    back: 'A replication slot keeps the leader’s log until that replica has received it. PostgreSQL’s `max_slot_wal_keep_size` defaults to `-1`, no limit, so a dead replica’s slot grows until the disk is full.',
    kind: 'concept',
  },
] satisfies Flashcard[];
