import type { Flashcard } from '../schemas';

const lesson = 'access-and-logic-testing';

export default [
  {
    id: 'a4-success-fails',
    lesson,
    front: 'How does an access test differ from most other tests?',
    back: 'The expected result is a refusal. If the call succeeds, the test fails. Such flaws raise no error, so somebody must write down beforehand who has to be refused.',
    kind: 'concept',
  },
  {
    id: 'a4-three-dimensions',
    lesson,
    front: 'What are the three dimensions of a useful access matrix?',
    back: 'Route, role, and whose record. Without the third, a manager who reads another partner’s data looks like a manager who does the job.',
    kind: 'concept',
  },
  {
    id: 'a4-accounts',
    lesson,
    front: 'Which accounts does an access matrix need?',
    back: 'Two of every role, in two different partners. With one partner, everybody is at home, and a missing check cannot be seen.',
    kind: 'concept',
  },
  {
    id: 'a4-refusal',
    lesson,
    front: 'Four things to check in a refusal?',
    back: 'The exact status (403 or 404), a body that says nothing about the record, unchanged data, and no message sent. A 401 or a 500 does not count.',
    kind: 'concept',
  },
  {
    id: 'a4-cells',
    lesson,
    front: '39 routes, five roles, two accounts of each, two target partners. How many tests?',
    back: '39 × 5 × 2 × 2 = 780. Know the number before the run. A loop over an empty list is green too.',
    kind: 'number',
  },
  {
    id: 'a4-row-approval',
    lesson,
    front: 'A coding agent adds a route and its row in the matrix. What is the danger?',
    back: 'The row was read from the code, so the table agrees with the flaw. Code and row need different approval: the product’s owner reviews each changed cell.',
    kind: 'concept',
  },
  {
    id: 'a4-six-questions',
    lesson,
    front: 'Which six questions do you ask of a business rule?',
    back: 'Again? In another order? Exactly at the limit? With two accounts? Through another door? What did it depend on, and has that changed?',
    kind: 'concept',
  },
  {
    id: 'a4-matrix-or-questions',
    lesson,
    front: 'Access matrix vs questions about rules?',
    back: 'The matrix finds one call that should have been refused. It is complete for its routes and roles. Questions find allowed calls whose sum does harm. They are never complete, and need somebody who knows the business.',
    kind: 'trade-off',
  },
  {
    id: 'a4-accepted',
    lesson,
    front: 'You leave a known gap in a business rule. What do you write down?',
    back: 'What is accepted, the largest loss, who accepted it, and what you will count. A test whose name begins with “accepted” keeps the gap visible.',
    kind: 'trade-off',
  },
] satisfies Flashcard[];
