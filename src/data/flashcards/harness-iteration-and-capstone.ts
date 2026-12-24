import type { Flashcard } from '../schemas';

const lesson = 'harness-iteration-and-capstone';

export default [
  {
    id: 'h9-four-things',
    lesson,
    front: 'What should each failure leave behind?',
    back: 'A cause, a test case, one fix in the layer that failed, and a note on why the new part exists.',
    kind: 'concept',
  },
  {
    id: 'h9-strength',
    lesson,
    front:
      'Order these fixes from strongest to weakest: remind, enforce, remove the possibility, detect, inform.',
    back: 'Remove the possibility, enforce, detect, inform, remind. Go up a level each time the same failure returns.',
    kind: 'concept',
  },
  {
    id: 'h9-set-size',
    lesson,
    front: 'How many tasks do you need to start an evaluation set?',
    back: '20 to 50 simple ones from real failures, according to Anthropic. Early changes have large effects, so small sets can show them.',
    kind: 'number',
  },
  {
    id: 'h9-noise',
    lesson,
    front: 'Your score goes from 30 to 33 of 50. Is it better?',
    back: 'You cannot tell. At 60% success, chance moves 50 tasks by about 7 points. Repeat the runs, and compare task by task.',
    kind: 'number',
  },
  {
    id: 'h9-two-sets',
    lesson,
    front: 'Regression set vs capability set?',
    back: 'Regression: tasks that should nearly always pass, run on every change. Capability: hard tasks that show progress. Move tasks across when they pass reliably.',
    kind: 'trade-off',
  },
  {
    id: 'h9-remove',
    lesson,
    front: 'What do you do with the harness when a new model arrives?',
    back: 'Run your set, then remove one part at a time and keep out what is not missed. Never remove permissions or human gates for this reason.',
    kind: 'concept',
  },
  {
    id: 'h9-feeling',
    lesson,
    front: 'What did METR’s 2025 study show about judging AI’s effect by feeling?',
    back: '16 experienced developers were 19% slower with early-2025 tools, and believed that they were 20% faster. Measure.',
    kind: 'number',
  },
  {
    id: 'h9-negative-cases',
    lesson,
    front: 'Why include tasks where the right answer is “do nothing”?',
    back: 'Without them, an agent that always acts looks perfect. False corrections cost more trust than missed ones.',
    kind: 'concept',
  },
  {
    id: 'h9-smallest',
    lesson,
    front: 'What is the smallest harness worth starting with?',
    back: 'A loop with limits, few tools, a sandbox, one check that the harness runs, and a trace. Add a part when a failure asks for it.',
    kind: 'concept',
  },
] satisfies Flashcard[];
