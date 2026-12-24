import type { Flashcard } from '../schemas';

const lesson = 'database-cost';

export default [
  {
    id: 'p3-bill',
    lesson,
    front:
      'A database does half the work since last week. Which parts of its bill fall by themselves?',
    back: 'I/O, if it is charged by the request, and later automatic backups. Machines stay until somebody removes or shrinks one. Allocated disk stays too.',
    kind: 'concept',
  },
  {
    id: 'p3-costliest',
    lesson,
    front: 'Why is the slowest query often not the costliest?',
    back: 'Cost is calls × mean time. One export of 90 s is 90 s a day. A lookup of 1.5 ms, called 4 million times, is 6,000 s. Sort pg_stat_statements by total time.',
    kind: 'concept',
  },
  {
    id: 'p3-n-plus-one',
    lesson,
    front: 'How do you find an N+1 without reading the code?',
    back: 'Divide the calls of a statement by the page views in the same hour. 16 million calls for 100,000 views are 160 queries for each view.',
    kind: 'number',
  },
  {
    id: 'p3-four-costs',
    lesson,
    front: 'What does an N+1 cost, apart from a slow page?',
    back: 'Network trips, a connection that is held during all of them, processor time to start and end each query, and sometimes the same rows read again and again.',
    kind: 'concept',
  },
  {
    id: 'p3-index-cost',
    lesson,
    front: 'What is the real price of an index that nobody uses?',
    back: 'Its disk is cheap. Every insert has to update it, the log and the replicas carry more, and its pages take memory from the pages that queries need.',
    kind: 'trade-off',
  },
  {
    id: 'p3-unused',
    lesson,
    front: 'idx_scan is 0 for an index. What do you check before you drop it?',
    back: 'The counter on every replica, since each server counts only its own work. The age of the counter: a full month or term. And whether a constraint needs the index.',
    kind: 'concept',
  },
  {
    id: 'p3-order',
    lesson,
    front: 'In which order do you make room in a database?',
    back: 'Fewer queries, a better index, then a cache, a replica or a bigger machine. The first two remove work. The other three carry it and send a bill every month.',
    kind: 'trade-off',
  },
  {
    id: 'p3-replica',
    lesson,
    front: 'Which sum decides whether a read replica can go?',
    back: 'The busiest hour with one more machine lost. If the primary is 30% busy and all reads are 26%, the machine that is left runs at 56%. Compare that with your limit.',
    kind: 'number',
  },
  {
    id: 'p3-shrink',
    lesson,
    front: 'You deleted a third of a table, and the storage bill is the same. Why?',
    back: 'Vacuuming keeps the space for new rows. The file stays, and an allocated disk never shrinks. Dropping a partition frees the file. Aurora then charges for less.',
    kind: 'concept',
  },
] satisfies Flashcard[];
