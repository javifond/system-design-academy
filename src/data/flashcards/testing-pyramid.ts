import type { Flashcard } from '../schemas';

const lesson = 'testing-pyramid';

export default [
  {
    id: 'd1-choose',
    lesson,
    front: 'How do you decide which kind of test to write?',
    back: 'Name the failure that you fear, then write the smallest test that would go red because of it. The shape of the suite is a result, not a goal.',
    kind: 'concept',
  },
  {
    id: 'd1-feedback',
    lesson,
    front: 'Which three properties does good test feedback have?',
    back: 'It is fast, it is reliable, and it isolates the failure: it points at the few lines that could be wrong.',
    kind: 'concept',
  },
  {
    id: 'd1-size-scope',
    lesson,
    front: 'Test size vs test scope?',
    back: 'Size: what the test needs to run (one process, one machine, or more). Scope: how much code it checks. Size mostly decides speed and reliability, and scope mostly decides realism.',
    kind: 'trade-off',
  },
  {
    id: 'd1-ratio',
    lesson,
    front: 'Where does the 70/20/10 split come from, and how binding is it?',
    back: 'Google’s testing blog, 2015, as “a good first guess”. Its 2020 book says about 80/15/5. Neither is a measured optimum.',
    kind: 'number',
  },
  {
    id: 'd1-shapes',
    lesson,
    front: 'Ice cream cone vs hourglass?',
    back: 'Cone: mostly end-to-end tests, with few below. Hourglass: many unit and many end-to-end tests, and few integration tests between them.',
    kind: 'concept',
  },
  {
    id: 'd1-honeycomb',
    lesson,
    front: 'When does a honeycomb suit better than a pyramid?',
    back: 'For a small service whose difficulty is in how it talks to others. Mostly integration tests through its own API, few tests of its details. Code full of rules still wants a pyramid.',
    kind: 'trade-off',
  },
  {
    id: 'd1-contract',
    lesson,
    front: 'How does a consumer-driven contract test keep a mock honest?',
    back: 'The caller’s test records what it asks for and needs. The provider’s pipeline sends the same requests to the real service. A missing field fails there, before the release.',
    kind: 'concept',
  },
  {
    id: 'd1-contract-limits',
    lesson,
    front: 'What does a contract test not tell you?',
    back: 'Whether the values are right, whether the provider is fast enough, or anything about callers that you cannot name, as with a public API.',
    kind: 'trade-off',
  },
  {
    id: 'd1-coverage',
    lesson,
    front: 'Coverage vs mutation testing?',
    back: 'Coverage shows which lines ran, so it finds code with no test. Mutation testing makes a small fault and asks whether a test goes red, so it finds code that runs unchecked.',
    kind: 'trade-off',
  },
] satisfies Flashcard[];
