import type { Flashcard } from '../schemas';

const lesson = 'security-scanning';

export default [
  {
    id: 'a3-three-views',
    lesson,
    front: 'Static, dynamic, interactive: what is each one blind to?',
    back: 'Static: settings, and whether the code is ever used. Dynamic: every route that it does not reach, and the line of code. Interactive: code that no test or person touches.',
    kind: 'trade-off',
  },
  {
    id: 'a3-taint',
    lesson,
    front: 'What are source, sink and sanitiser?',
    back: 'Source: where text from outside comes in. Sink: where it can do harm, such as a query. Sanitiser: what makes it harmless on the way. A result means that text can go from source to sink without a sanitiser.',
    kind: 'concept',
  },
  {
    id: 'a3-one-function',
    lesson,
    front:
      'The same flaw is found in one place and missed in another. Why might a static tool do that?',
    back: 'In the second place, the text passes through a function or a file. Many tools follow data within one function only, because the whole program takes far more time and memory.',
    kind: 'concept',
  },
  {
    id: 'a3-reached',
    lesson,
    front: 'Which three numbers show the coverage of a dynamic scan?',
    back: 'Routes that exist, from the router. Routes that were asked. Routes that were reached: at least one success while signed in. Take the last two from your own gateway’s log.',
    kind: 'concept',
  },
  {
    id: 'a3-order',
    lesson,
    front: 'In which order do you sort a few hundred results?',
    back: 'Same cause? Part of what we run? True? Who can reach it, and what would happen? Who fixes it, by when? A script answers the first two, so people read less.',
    kind: 'concept',
  },
  {
    id: 'a3-line-number',
    lesson,
    front: 'Why must a baseline not compare line numbers?',
    back: 'Somebody adds a line above, and every old result below it looks new. Compare rule, file and code, or the tool’s fingerprint, after you have checked that it is really filled in.',
    kind: 'concept',
  },
  {
    id: 'a3-ten-percent',
    lesson,
    front: 'How many false alarms does Google accept from a check?',
    back: 'None from a check that breaks the build. Less than 10% from one in code review, and a correct report that nobody acts on counts as a false one.',
    kind: 'number',
  },
  {
    id: 'a3-fix-rate',
    lesson,
    front:
      'Same analysis, same rate of false alarms: when did Facebook’s engineers fix the results?',
    back: 'As a list handed to developers: almost never. As comments on the change they were working on: over 70%.',
    kind: 'number',
  },
  {
    id: 'a3-planted',
    lesson,
    front: 'Where do you plant a flaw to test a scanner, and what does it prove?',
    back: 'Only in staging, behind the sign-in, late in the list, one for each role. If it is not reported, the scan is broken. If it is, one rule reached one place. It is not a detection rate.',
    kind: 'concept',
  },
] satisfies Flashcard[];
