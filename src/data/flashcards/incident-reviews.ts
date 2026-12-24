import type { Flashcard } from '../schemas';

const lesson = 'incident-reviews';

export default [
  {
    id: 'o9-triggers',
    lesson,
    front: 'When do you decide which incidents get a review, and what are common triggers?',
    back: 'Before the incident. Common triggers: users noticed, data was lost, on-call had to step in, it took too long, or monitoring missed it. Include near misses.',
    kind: 'concept',
  },
  {
    id: 'o9-timeline-line',
    lesson,
    front: 'What does each line of a timeline need?',
    back: 'A time in the one zone named at the top, a fact, and a source. What somebody concluded goes in its own column. Gaps are written down as findings.',
    kind: 'concept',
  },
  {
    id: 'o9-harm-detection',
    lesson,
    front: 'Why must a timeline begin with the harm, and not with the alert?',
    back: 'The gap between them is often the longest part. If it is missing, you train people to react faster, although the system was silent for hours.',
    kind: 'concept',
  },
  {
    id: 'o9-clocks',
    lesson,
    front: 'In your timeline, a complaint arrives before the event that caused it. What now?',
    back: 'Suspect a clock. Find one clock that saw both events, such as the server that received them, and note the difference. Never move a line to fit the story.',
    kind: 'concept',
  },
  {
    id: 'o9-blameless',
    lesson,
    front: 'Blameless review: why, and what does it not mean?',
    back: 'People who fear punishment hide facts that you need. It does not mean vague, or without owners: say exactly what was done, by role, and what will change.',
    kind: 'concept',
  },
  {
    id: 'o9-outcome-bias',
    lesson,
    front: 'What did Baron and Hershey show about outcome bias in 1988?',
    back: 'With the same facts, the decision that ended well got the better mark in 44.3% of pairs, and the one that ended badly in 9.3%. Most of those asked said that results should not count.',
    kind: 'number',
  },
  {
    id: 'o9-five-whys',
    lesson,
    front: 'What is the limit of “five whys”, and what do you write instead?',
    back: 'It follows one path, and you choose its start and end. Write three lists of contributing causes: what made it possible, what made it worse, what made it hard to see.',
    kind: 'trade-off',
  },
  {
    id: 'o9-strength',
    lesson,
    front: 'How do you tell a strong action from a weak one?',
    back: 'Ask how much it depends on people remembering. Weak: training, warnings, a second approval. Middle: a short checklist, an alert. Strong: the tool refuses, or a test fails.',
    kind: 'trade-off',
  },
  {
    id: 'o9-action-parts',
    lesson,
    front: 'Which four things does every action need, and how many actions do you keep?',
    back: 'A change to the system that can be checked, one owner, a date, and a test that fails today. Keep three to five, and write down what you rejected.',
    kind: 'concept',
  },
] satisfies Flashcard[];
