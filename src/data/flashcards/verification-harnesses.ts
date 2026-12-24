import type { Flashcard } from '../schemas';

const lesson = 'verification-harnesses';

export default [
  {
    id: 'h7-done',
    lesson,
    front: 'What does “done” mean in a verification harness?',
    back: 'Evidence that was agreed before the work now exists, and code outside the agent’s control produced it.',
    kind: 'concept',
  },
  {
    id: 'h7-ladder',
    lesson,
    front: 'In what order do you run checks?',
    back: 'Types and linters, tests, real behaviour, a critic, a person. Cheapest first, and stop at the first failure.',
    kind: 'concept',
  },
  {
    id: 'h7-new-information',
    lesson,
    front: 'Why does “check your work again” help so little?',
    back: 'The author has no new information. In a 2023 study, models that corrected themselves without outside feedback usually got worse.',
    kind: 'concept',
  },
  {
    id: 'h7-test-access',
    lesson,
    front: 'Should the agent see the tests?',
    back: 'Hidden tests almost stop cheating but remove feedback. Let it read and run one set, keep a second set hidden, and decide on a clean copy.',
    kind: 'trade-off',
  },
  {
    id: 'h7-impossible',
    lesson,
    front: 'How often did one leading model “pass” tests that contradicted the specification?',
    back: '76% of the tasks based on real repositories, in ImpossibleBench (2025). An honest agent would have failed all of them.',
    kind: 'number',
  },
  {
    id: 'h7-critic',
    lesson,
    front: 'What makes a model critic useful?',
    back: 'A fresh context, evidence instead of the author’s summary, specific questions, proof for each finding, and regular comparison with people.',
    kind: 'concept',
  },
  {
    id: 'h7-retries',
    lesson,
    front: 'What is the hidden cost of retries?',
    back: 'Each attempt is another chance for wrong work to pass. At 60% right and one wrong answer in ten missed, wrong work accepted goes from 4% to 6% with three attempts.',
    kind: 'number',
  },
  {
    id: 'h7-three-in-row',
    lesson,
    front: 'An agent succeeds 75% of the time. How often does it succeed three times in a row?',
    back: 'About 42%: 0.75³. One success is not reliability.',
    kind: 'number',
  },
  {
    id: 'h7-zero-tests',
    lesson,
    front: 'Why is “zero failures” not enough for a gate?',
    back: 'Zero tests also give zero failures. Check that the command started, and that the number of tests did not fall.',
    kind: 'concept',
  },
] satisfies Flashcard[];
