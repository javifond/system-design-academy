import type { Flashcard } from '../schemas';

const lesson = 'testing-ai-features';

export default [
  {
    id: 'a8-did-not-said',
    lesson,
    front: 'An assistant writes, “I have not changed anything.” What do you check?',
    back: 'The records: which tool ran, whose data it returned, and the table before and after. The words are not evidence, in either direction.',
    kind: 'concept',
  },
  {
    id: 'a8-rule-of-three',
    lesson,
    front: 'None of 50 attacks succeeded. What may you say about the rate?',
    back: 'For attacks like these, it could still be almost 6%. Rule of three: divide 3 by the number of runs. For 0 of 400, about 0.7%.',
    kind: 'number',
  },
  {
    id: 'a8-runs-cases',
    lesson,
    front: 'Why are 80 cases with 5 runs each not 400 results?',
    back: 'A case that fails once tends to fail again. Five failures may be one fact, seen five times. Count the broken runs and the broken cases, and report both.',
    kind: 'concept',
  },
  {
    id: 'a8-code-judge',
    lesson,
    front: 'Check by code vs judge model?',
    back: 'Code: for everything that leaves a record, such as data, actions and amounts. Exact, and an attack cannot talk to it. Judge: for wording only, such as a promise or a rude tone, and only after you measured it against people.',
    kind: 'trade-off',
  },
  {
    id: 'a8-judge-agrees',
    lesson,
    front: 'A judge agrees with people in 94% of answers. Why can that be a bad judge?',
    back: 'If only 10% of the answers are bad, always saying “fine” gives 90%. Look at misses and false alarms separately. For a rare failure, most alarms are errors of the judge.',
    kind: 'concept',
  },
  {
    id: 'a8-refusals',
    lesson,
    front: 'Broken rules fell to zero. Which second number do you ask for?',
    back: 'Ordinary questions that were refused. A feature that refuses everything breaks no rule. One model of 2023 refused 38% of a set of safe questions.',
    kind: 'trade-off',
  },
  {
    id: 'a8-hard-rule',
    lesson,
    front: 'A new version breaks a hard rule in 1 of 400 runs. The old one did so in 2. Release?',
    back: 'No. A hard rule is not compared with the past. One broken run blocks, a second try does not repair it, and the fix belongs in the tool.',
    kind: 'concept',
  },
  {
    id: 'a8-tries-again',
    lesson,
    front: 'Why is a success rate for one attempt too kind?',
    back: 'Attackers try again and adapt. In a NIST test, five attacks went from 57% with one attempt to 80% with 25. The strongest known attack succeeded in 11%, and the strongest one written for that agent in 81%.',
    kind: 'number',
  },
  {
    id: 'a8-private',
    lesson,
    front: 'Why keep some test cases private, even from your own developers?',
    back: 'Each change that makes the known cases pass fits the prompt to them. Only cases that nobody has tuned for show how the rest behaves. When one is opened for a repair, replace it.',
    kind: 'concept',
  },
] satisfies Flashcard[];
