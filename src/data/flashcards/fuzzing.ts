import type { Flashcard } from '../schemas';

const lesson = 'fuzzing';

export default [
  {
    id: 'a5-property',
    lesson,
    front: 'Example test vs property?',
    back: 'An example checks one input against one expected output. A property is a rule that must hold for every input, and a generator looks for the exception. Keep both: examples are easier to read.',
    kind: 'trade-off',
  },
  {
    id: 'a5-five-kinds',
    lesson,
    front: 'Name five kinds of property.',
    back: 'Round trip. Never more than, or never less than. Order does not matter. Same as a slow, simple version. Nothing but the declared error.',
    kind: 'concept',
  },
  {
    id: 'a5-suspects',
    lesson,
    front: 'A property fails. What are the three suspects?',
    back: 'The code, the rule and the generator. The authors of QuickCheck found their errors divided roughly evenly between the three.',
    kind: 'concept',
  },
  {
    id: 'a5-spread',
    lesson,
    front:
      'Trips of up to four hours are spread evenly over a year. How many contain the moment when the clocks go back?',
    back: '120 of 525,600 minutes, so about 1 in 4,400. With 100 trips, the chance to try even one is 2%. Put some of the values near the danger, and count them.',
    kind: 'number',
  },
  {
    id: 'a5-shrinking',
    lesson,
    front: 'Does shrinking find the smallest input that fails?',
    back: 'Not always. It stops when none of the simpler inputs that it tries still fails. The result is easy to read, and that is the purpose.',
    kind: 'concept',
  },
  {
    id: 'a5-seed',
    lesson,
    front: 'Is a saved seed a good regression test?',
    back: 'No. It repeats the run only while the generator stays the same. Write the shrunk input down as an ordinary test with its expected value.',
    kind: 'concept',
  },
  {
    id: 'a5-coverage',
    lesson,
    front: 'How does coverage-guided fuzzing get past a check that chance never passes?',
    back: 'The program reports which code each input reached. An input that reached something new is saved in the corpus and changed further, so the fuzzer solves the check step by step.',
    kind: 'concept',
  },
  {
    id: 'a5-memory-safe',
    lesson,
    front: 'What can a fuzzer still find in a memory-safe language?',
    back: 'Hangs, errors that nobody expected, and wrong results. The last kind only if you bring a property, because nothing crashes.',
    kind: 'concept',
  },
  {
    id: 'a5-clean-night',
    lesson,
    front: '200,000 generated values passed. What does that prove?',
    back: 'With 95% confidence, fewer than about 1 in 67,000 fail (3 divided by the number of values). But only of the values that this generator makes, and only by the rules that you wrote.',
    kind: 'number',
  },
] satisfies Flashcard[];
