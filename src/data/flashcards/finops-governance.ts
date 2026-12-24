import type { Flashcard } from '../schemas';

const lesson = 'finops-governance';

export default [
  {
    id: 'p8-tags',
    lesson,
    front: 'Why are your new tags not on the Amazon bill, and what can a backfill repair?',
    back: 'A tag must be activated for billing first. A backfill switches it on for up to 12 earlier months, but only from the day when the resource really carried it.',
    kind: 'concept',
  },
  {
    id: 'p8-shared',
    lesson,
    front: 'A cost has no single owner. How can you share it?',
    back: 'Evenly, in proportion to measured use, or by fixed shares. Or leave it in a central budget on purpose. In every case write down the rule and one name.',
    kind: 'concept',
  },
  {
    id: 'p8-cluster',
    lesson,
    front: 'How do you split a shared Kubernetes cluster between teams?',
    back: 'By the larger of what each reserved and what it used. Keep idle space on the platform team’s line to decide who acts. Add it back in to work out a unit cost.',
    kind: 'concept',
  },
  {
    id: 'p8-showback',
    lesson,
    front: 'Showback vs chargeback?',
    back: 'Showback shows a team its cost. Chargeback takes it from the team’s budget. Showback is always needed. Chargeback pays off when units have their own profit and loss.',
    kind: 'trade-off',
  },
  {
    id: 'p8-budget-anomaly',
    lesson,
    front: 'Budget vs anomaly detection?',
    back: 'A budget compares with the plan, and finds slow growth. Anomaly detection compares with a normal day, and finds a jump. Each is blind where the other sees.',
    kind: 'trade-off',
  },
  {
    id: 'p8-late',
    lesson,
    front: 'How late can a cost anomaly alert be, and what do you do about it?',
    back: 'Up to 24 hours on Amazon, because it reads billing data. For what can run away in hours, count units in your own system and multiply by the price.',
    kind: 'number',
  },
  {
    id: 'p8-estimate',
    lesson,
    front: 'What does a cost estimate in a pull request see, and what not?',
    back: 'It sees the price of resources in the infrastructure code. It knows use only if you tell it, and nothing about a loop or a schedule in application code.',
    kind: 'concept',
  },
  {
    id: 'p8-design',
    lesson,
    front: 'Which four things belong in the cost paragraph of a design document?',
    back: 'The cost of a unit, today and at ten times the load. The largest line. What would stop it. What is not included.',
    kind: 'concept',
  },
  {
    id: 'p8-avoidance',
    lesson,
    front: 'Why do you never add avoidance to savings?',
    back: 'A saving is the difference between two invoices, and finance can check it. Avoidance is an estimate of a rise that never came. Added up, the sum is on no bill.',
    kind: 'concept',
  },
] satisfies Flashcard[];
