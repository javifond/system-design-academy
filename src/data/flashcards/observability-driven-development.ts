import type { Flashcard } from '../schemas';

const lesson = 'observability-driven-development';

export default [
  {
    id: 'o8-question',
    lesson,
    front: 'Observability-driven development: which question comes before the code?',
    back: 'How will I know in production that it works, and for whom does it not? The answer decides which fields the change records, and in which pull request: the same one.',
    kind: 'concept',
  },
  {
    id: 'o8-span-test',
    lesson,
    front: 'How do you test telemetry in a unit test, and what does the test not prove?',
    back: 'Keep finished spans in memory, run the code, and compare all attributes. An extra field, such as a phone number, then fails too. It does not prove that the data arrives in production.',
    kind: 'concept',
  },
  {
    id: 'o8-own-change',
    lesson,
    front: 'You look at your change after the release. Compare with yesterday, or by version?',
    back: 'By version, in the same hour. A comparison with yesterday also compares the day, the traffic and every other change.',
    kind: 'trade-off',
  },
  {
    id: 'o8-bundle',
    lesson,
    front: 'What belongs in an evidence bundle for an agent?',
    back: 'The problem in one line, the window, every change with its diff, one bad and one good trace, grouped events, the running code, a map of the services, and what is missing.',
    kind: 'concept',
  },
  {
    id: 'o8-grouped',
    lesson,
    front: 'Why give an agent grouped results and not raw log lines?',
    back: 'A group counts every event in a few lines. Pasted lines fill the context window, show only what was on top, and leave out the successes.',
    kind: 'trade-off',
  },
  {
    id: 'o8-all-on-new',
    lesson,
    front: '“All failures are on the new version.” When does that prove nothing?',
    back: 'When every copy runs the new version. Then all successes are on it too. Compare the share of failures by version, or roll back and see whether it falls.',
    kind: 'concept',
  },
  {
    id: 'o8-hypothesis',
    lesson,
    front: 'An agent names a cause. What do you ask for?',
    back: 'The mechanism, evidence for it, evidence against it, what would prove it wrong, and the cheapest next check. Then run that check outside the agent.',
    kind: 'concept',
  },
  {
    id: 'o8-access',
    lesson,
    front: 'What access does an agent need to diagnose production?',
    back: 'Its own read-only credential, a view without personal data, and limits on time, rows and range that the tool or database enforces. Log text is untrusted, so whoever reads it must not act on it alone.',
    kind: 'concept',
  },
  {
    id: 'o8-benchmark',
    lesson,
    front: 'How often did the best of five agents name every cause in a 2026 benchmark?',
    back: 'In 25.3% of tasks with a realistic user report, and in 10.0% with a vague one. Without the source code, accuracy fell by 9 to 16 percentage points.',
    kind: 'number',
  },
] satisfies Flashcard[];
