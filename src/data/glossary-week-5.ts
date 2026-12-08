import type { GlossaryDraft } from './glossary';

/** Week 5 glossary entries. Kept in its own file so parallel weeks don't edit the same lines. */
export const GLOSSARY_WEEK_5: GlossaryDraft[] = [
  {
    id: 'lfu',
    term: 'LFU',
    expansion: 'Least frequently used',
    short: 'An eviction policy that removes the entry read the fewest times.',
    definition:
      'When a cache is full, evict the entry with the lowest access count. It protects popular entries from one-off scans, but without some decay it clings to entries that used to be popular. Redis offers an approximate version whose counters decay over time.',
    lesson: 'caching-strategies-eviction',
  },
];
