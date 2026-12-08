import type { GlossaryDraft } from './glossary';

/** Week 3 glossary entries. Kept in its own file so parallel weeks don't edit the same lines. */
export const GLOSSARY_WEEK_3: GlossaryDraft[] = [
  {
    id: 'orm',
    term: 'ORM',
    expansion: 'Object-relational mapper',
    short: 'A library that maps database rows to objects in your code, and writes the SQL for you.',
    definition:
      'A library, such as Active Record, Django’s models or Hibernate, that maps tables to classes and rows to objects. It saves boilerplate, but it can hide the queries it runs; the classic trap is loading a list and then one extra query per item (the N+1 problem).',
    lesson: 'relational-model-indexes',
  },
  {
    id: 'hot',
    term: 'HOT',
    expansion: 'Heap-only tuple',
    short:
      'A PostgreSQL update that writes the new row version on the same page and skips every index.',
    definition:
      'PostgreSQL’s cheap path for an `UPDATE`: when no indexed column changes and the old row’s page has free space, the new version is written there and no index entries are added. Indexing a column that changes on every update rules it out for that table.',
    lesson: 'relational-model-indexes',
  },
  {
    id: 'ssi',
    term: 'SSI',
    expansion: 'Serializable snapshot isolation',
    short:
      'Snapshot isolation plus checks that roll back one transaction when concurrent ones could not have run in any serial order.',
    definition:
      'The technique behind PostgreSQL’s serializable level since version 9.1. Transactions read from snapshots and never block each other for reads; the database tracks which transaction read what another then changed, and when it sees a dangerous pattern it aborts one with a serialization failure (error code `40001`). The application must retry it.',
    lesson: 'acid-isolation-levels',
  },
  {
    id: 'bson',
    term: 'BSON',
    expansion: 'Binary JSON',
    short:
      'The binary encoding MongoDB uses to store documents: JSON-like, with extra types such as dates.',
    definition:
      'MongoDB’s storage and wire format for documents. It encodes the same nested objects and arrays as JSON, adds types such as dates and binary data, and is what MongoDB’s 16 mebibyte document limit is measured in.',
    lesson: 'document-wide-column-key-value',
  },
];
