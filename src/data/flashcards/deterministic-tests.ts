import type { Flashcard } from '../schemas';

const lesson = 'deterministic-tests';

export default [
  {
    id: 'd2-arithmetic',
    lesson,
    front: '1,000 tests each fail by chance once in 1,000 runs. How often is a run green?',
    back: 'About 37% of the time: 0.999 to the power of 1,000. Every test must be green at once, so small rates multiply.',
    kind: 'number',
  },
  {
    id: 'd2-trust',
    lesson,
    front: 'At what rate does Google say that flaky tests begin to lose value?',
    back: 'As you approach 1%. Its own rate was about 0.15% in 2020. The cost is not only time: people stop reacting to red.',
    kind: 'number',
  },
  {
    id: 'd2-causes',
    lesson,
    front: 'What were the three largest causes in the 2014 study of flaky tests?',
    back: 'Not waiting properly for something asynchronous (74 of 161), concurrency (32) and test order (19). 126 of the 161 were flaky from the day they were written.',
    kind: 'number',
  },
  {
    id: 'd2-clock',
    lesson,
    front: 'What does Vitest’s fake clock not change?',
    back: 'Any other clock: `now()` in the database, the browser, another service. Pass the time in as a parameter, also to the query.',
    kind: 'concept',
  },
  {
    id: 'd2-transaction',
    lesson,
    front: 'What does a transaction per test make impossible or strange?',
    back: 'Code that commits and two users at once cannot be tested. In PostgreSQL, `now()` stands still, and sequence values do not go back.',
    kind: 'trade-off',
  },
  {
    id: 'd2-waiting',
    lesson,
    front: 'Fixed pause vs waiting for a condition?',
    back: 'A pause is a guess: too long on a fast day, too short on a slow one. A condition continues as soon as it is true, and fails with a clear limit.',
    kind: 'trade-off',
  },
  {
    id: 'd2-retry',
    lesson,
    front: 'What does one automatic retry do to a real fault that hits 1 case in 14?',
    back: 'It hides it 195 times in 196. A retry squares noise and rare faults alike, so report “flaky” and treat it as a defect.',
    kind: 'number',
  },
  {
    id: 'd2-quarantine',
    lesson,
    front: 'Which rules keep a quarantine from becoming a cemetery?',
    back: 'The test still runs but does not block. It has an owner and an end date, the list has a maximum, and on the date you repair or delete.',
    kind: 'concept',
  },
  {
    id: 'd2-recordings',
    lesson,
    front: 'You answer in place of an outside provider. How do you notice that it has changed?',
    back: 'Send a few real requests to its test system on a schedule, and compare the shape with the recordings. A difference opens a ticket. It does not block merges.',
    kind: 'concept',
  },
] satisfies Flashcard[];
