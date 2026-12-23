import type { Flashcard } from '../../schemas';

const lesson = 'storage-and-transactions';

export default [
  {
    id: 'l10-codd',
    lesson,
    front: 'What was the relational model’s main promise (Codd, 1970)?',
    back: 'That users should not need to know how data is organised in the machine. You describe the result in SQL; the planner decides how to get it, so adding an index changes speed without changing queries.',
    kind: 'concept',
  },
  {
    id: 'l10-normalise',
    lesson,
    front: 'Normalised vs denormalised: the trade-off?',
    back: 'Normalised stores each fact once: simpler, safer writes, reads need joins. Denormalised copies facts to where they are read: faster reads, but every copy must be updated. Start normalised; denormalise a measured read path.',
    kind: 'trade-off',
  },
  {
    id: 'l10-btree',
    lesson,
    front: 'What does a B-tree index serve?',
    back: 'Equality and range conditions (`<`, `<=`, `=`, `>=`, `>`) on sortable data, and reads in sorted order. It is the default index type in PostgreSQL.',
    kind: 'concept',
  },
  {
    id: 'l10-column-order',
    lesson,
    front: 'How do you order the columns of a multicolumn index?',
    back: 'Equality columns first, then the one range or sort column, then a tiebreaker if you page. The index is most efficient when the query constrains its leading (leftmost) columns.',
    kind: 'concept',
  },
  {
    id: 'l10-skip-scan',
    lesson,
    front: 'What changed about the leftmost-column rule in PostgreSQL 18?',
    back: 'PostgreSQL 18 added skip scan: a B-tree index can serve a query with no condition on its leading column by searching once per distinct value. The planner generally does this only when that column has few distinct values.',
    kind: 'concept',
  },
  {
    id: 'l10-covering',
    lesson,
    front: 'When does a PostgreSQL index-only scan actually skip the heap?',
    back: 'When the query uses only columns in the index (key or `INCLUDE`) and the visibility map marks the row’s page all-visible. On tables whose rows change constantly it often has to visit the heap anyway.',
    kind: 'concept',
  },
  {
    id: 'l10-write-cost',
    lesson,
    front: 'What does every index cost?',
    back: 'Work on every insert, update and delete, because it is kept in step with the table; storage; and in PostgreSQL, an index on a frequently changed column rules out heap-only tuple updates. Drop unused indexes.',
    kind: 'trade-off',
  },
  {
    id: 'l10-hot',
    lesson,
    front: 'When is a PostgreSQL update a heap-only tuple (HOT) update?',
    back: 'When it changes no indexed column and the new row version fits on the same page. Then no index entries are written. A lower `fillfactor` leaves room and makes it more likely.',
    kind: 'concept',
  },
  {
    id: 'l10-heap-vs-clustered',
    lesson,
    front: 'PostgreSQL heap vs InnoDB clustered index: what does a secondary index point to?',
    back: 'PostgreSQL: the row’s location in the heap. InnoDB: the row’s primary key, which is then looked up in the clustered index. So in InnoDB a long primary key makes every secondary index bigger.',
    kind: 'trade-off',
  },
  {
    id: 'l10-innodb-keys',
    lesson,
    front: 'InnoDB page size, and why random primary keys hurt?',
    back: '16 KB pages by default. Rows live in the primary key’s B-tree, so random keys (UUID version 4) insert at random pages; RFC 9562 says time-ordered keys can be an order of magnitude or more better.',
    kind: 'number',
  },
  {
    id: 'l10-explain',
    lesson,
    front: '`EXPLAIN` vs `EXPLAIN ANALYZE`?',
    back: '`EXPLAIN` shows the chosen plan. `EXPLAIN ANALYZE` runs the statement and adds real times and row counts. On a write, wrap it in `BEGIN` … `ROLLBACK`, or it really writes.',
    kind: 'concept',
  },
  {
    id: 'l10-slow-by-design',
    lesson,
    front: 'Two patterns that get slower as data grows, whatever you index?',
    back: 'Large `OFFSET`s: skipped rows are still computed, so use keyset cursors (Lesson 3). N+1 queries: one query per item in a list, so eager-load (Rails: 11 queries become 2), as DataLoader does for GraphQL (Lesson 3).',
    kind: 'concept',
  },
] satisfies Flashcard[];
