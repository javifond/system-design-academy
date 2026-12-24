import type { Flashcard } from '../schemas';

const lesson = 'unit-economics';

export default [
  {
    id: 'p1-unit-cost',
    lesson,
    front: 'The bill rose by 20%. What do you work out before you react?',
    back: 'The unit cost: spending divided by something the business counts, such as customers. If customers grew by 25%, each one became cheaper, and the rise is growth.',
    kind: 'concept',
  },
  {
    id: 'p1-price-use',
    lesson,
    front: 'One line of the bill has doubled. What is the first question?',
    back: 'Did the price move, or the use? A line is price × use. A new price points to contracts, regions and settings. New use points to who uses it, and since when.',
    kind: 'concept',
  },
  {
    id: 'p1-marginal',
    lesson,
    front: 'Average cost vs marginal cost?',
    back: 'Average: the whole bill ÷ all units. Marginal: what one more unit adds. Marginal is lower when part of the bill is fixed, until growth forces the next step up.',
    kind: 'trade-off',
  },
  {
    id: 'p1-amdahl',
    lesson,
    front: 'Amdahl’s law, and its ceiling?',
    back: 'Speed-up = 1 ÷ ((1 − p) + p ÷ s), where p is the share that you improve and s how many times faster it gets. The ceiling is 1 ÷ (1 − p).',
    kind: 'number',
  },
  {
    id: 'p1-five-per-cent',
    lesson,
    front: 'A part takes 5% of the time. What does making it infinitely fast give you?',
    back: '1 ÷ 0.95: the whole becomes 1.05 times as fast. Making a part with 60% of the time twice as fast gives 1.43.',
    kind: 'number',
  },
  {
    id: 'p1-freed',
    lesson,
    front: 'You halved the processor use of a service. Why might the bill stay the same?',
    back: 'You rent machines, not work. Freed is not saved. The bill falls only when a node, a disk, a larger database or a contract is given back.',
    kind: 'concept',
  },
  {
    id: 'p1-payback',
    lesson,
    front: 'How do you decide whether a cost fix is worth doing?',
    back: 'Payback = cost of the work ÷ saving each month, with upkeep included. $96,000 of work for $2,000 a month takes 48 months.',
    kind: 'number',
  },
  {
    id: 'p1-agree',
    lesson,
    front: 'Which changes make a system faster, safer and cheaper at once?',
    back: 'Doing less work: fewer calls and less data. Switching off what nobody uses is free as well. Fuller machines and fewer copies are purchases: they cost latency or safety.',
    kind: 'trade-off',
  },
  {
    id: 'p1-request',
    lesson,
    front: 'How do you work out what 1,000 requests to one service cost?',
    back: 'Cost of the machines × the service’s share of what runs out first (processor or memory) ÷ its requests × 1,000. Say what is included, and keep the definition.',
    kind: 'concept',
  },
] satisfies Flashcard[];
