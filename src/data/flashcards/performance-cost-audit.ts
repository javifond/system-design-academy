import type { Flashcard } from '../schemas';

const lesson = 'performance-cost-audit';

export default [
  {
    id: 'p9-promise',
    lesson,
    front: 'What do you agree on before you look for savings?',
    back: 'The scope, the promise and the veto: what is examined, which SLOs will not move, and which person on call can stop a change that threatens them.',
    kind: 'concept',
  },
  {
    id: 'p9-baseline',
    lesson,
    front: 'What belongs in the baseline of an audit?',
    back: 'Dollars for each line, units, and latency with errors, all from the same normal month. Freeze it before you change anything.',
    kind: 'concept',
  },
  {
    id: 'p9-row',
    lesson,
    front: 'Which eight fields does each finding need?',
    back: 'Evidence, ceiling, what it takes away, effort, risk, owner, proof and undo. “Takes away: nothing” is rare, so ask twice.',
    kind: 'concept',
  },
  {
    id: 'p9-delay',
    lesson,
    front:
      'A one-day fix saves $9,000 a month. What does it cost to do a three-week project first?',
    back: 'The cost of delay: $300 a day × 21 days = $6,300. Short and certain work goes first, even when it is not the largest.',
    kind: 'number',
  },
  {
    id: 'p9-overlap',
    lesson,
    front: 'Two savings on one line: 12%, then 25%. How much together?',
    back: '34%, not 37%: 1 − 0.88 × 0.75. Fix the order, and calculate each saving from what the one before left over.',
    kind: 'number',
  },
  {
    id: 'p9-commit-last',
    lesson,
    front: 'Why does a commitment discount come after right-sizing?',
    back: 'You pay for what you promised, even if you stop using it. A discount on machines that you are about to remove locks the waste in. But name the month, and do not wait for perfection.',
    kind: 'trade-off',
  },
  {
    id: 'p9-refuse',
    lesson,
    front: 'What do you do with a saving that would break an SLO?',
    back: 'Refuse it in writing, with the amount and the reason. Or the business lowers the SLO in the open, with product at the table. An audit never lowers it silently.',
    kind: 'trade-off',
  },
  {
    id: 'p9-proof',
    lesson,
    front: 'How do you prove a saving on a bill when the business grows?',
    back: 'Compare the line with a forecast for this month: units × the new price of a unit, plus the fixed part. Growth hides a saving, and a quiet month invents one.',
    kind: 'concept',
  },
  {
    id: 'p9-two-pages',
    lesson,
    front: 'One page for engineering, one for finance. What differs?',
    back: 'The rows and totals are the same. Engineering sees evidence, risk, order and undo. Finance sees amounts, dates and certainty, with avoidance on a line of its own.',
    kind: 'concept',
  },
] satisfies Flashcard[];
