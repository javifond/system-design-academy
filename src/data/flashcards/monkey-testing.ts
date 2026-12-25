import type { Flashcard } from '../schemas';

const lesson = 'monkey-testing';

export default [
  {
    id: 'a6-fuzz-monkey',
    lesson,
    front: 'Fuzzing vs monkey testing?',
    back: 'Fuzzing varies the input of one call. A monkey varies which action comes next, when, and from which device. Both keep a seed.',
    kind: 'concept',
  },
  {
    id: 'a6-model',
    lesson,
    front: 'Why does a random user need a model of the allowed states?',
    back: 'To get past the first page and reach the end of a process. In some steps it ignores the model on purpose, so that refusals are tested too.',
    kind: 'concept',
  },
  {
    id: 'a6-oracle',
    lesson,
    front: 'A random run has 100,000 requests and no failed one. Why is that not a result?',
    back: 'The worst failures answer 200. Only rules about the state, checked after every step, can say that something is wrong.',
    kind: 'concept',
  },
  {
    id: 'a6-window',
    lesson,
    front:
      'A dependency answers after 3 seconds instead of 0.2. How much more often does a cancellation fall into the wait?',
    back: '3 ÷ 0.2 = 15 times, if cancellations are rare and evenly spread. The slowness does not create the race. It makes it visible.',
    kind: 'number',
  },
  {
    id: 'a6-seed',
    lesson,
    front: 'Same seed, 50 users at once, and the failure is gone. Why?',
    back: 'The seed repeats the choices, not who came first. Record the steps with start, end and answer, and hold open the wait that matters.',
    kind: 'concept',
  },
  {
    id: 'a6-expected',
    lesson,
    front: 'When is an error “expected under this fault”?',
    back: 'The route needs the slow dependency, the fault was on, the refusal was quick and honest, and nothing was left behind. Written down before the run.',
    kind: 'concept',
  },
  {
    id: 'a6-shrink',
    lesson,
    front: 'Three rules for shrinking a sequence of steps?',
    back: 'Keep the original time of each step. Demand that the same rule breaks. Do it where runs repeat, or a shorter case passes by chance.',
    kind: 'concept',
  },
  {
    id: 'a6-fix',
    lesson,
    front: 'Lock the row, or put the condition into the write?',
    back: 'Both close the gap between check and use. The lock holds a connection for the whole wait. The conditional write holds nothing, but you must handle “no row changed”.',
    kind: 'trade-off',
  },
  {
    id: 'a6-ui-api',
    lesson,
    front: 'Random user through the screen, or through the API?',
    back: 'API: many steps, races, checks on the server. Screen: few steps, more false alarms, but it finds “back”, double presses and state in the client. Start with the API.',
    kind: 'trade-off',
  },
] satisfies Flashcard[];
