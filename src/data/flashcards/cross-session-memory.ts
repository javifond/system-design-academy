import type { Flashcard } from '../schemas';

const lesson = 'cross-session-memory';

export default [
  {
    id: 'h5-what-memory-is',
    lesson,
    front: 'What is an agent’s memory between sessions?',
    back: 'Text that the harness saved and loads into the window again. The model has not changed, so memory costs tokens and can be wrong like any other context.',
    kind: 'concept',
  },
  {
    id: 'h5-four-kinds',
    lesson,
    front: 'Name four kinds of memory, and when each one ends.',
    back: 'Rules: when the team changes them. Working state: when the task is done. Learned facts: when they expire or are disproved. History: after its retention period.',
    kind: 'concept',
  },
  {
    id: 'h5-save-test',
    lesson,
    front: 'Which three questions decide whether to save something?',
    back: 'Will it matter in a later session? Will it stay true long enough? Is it missing from the source of truth? Save only if all three are yes.',
    kind: 'concept',
  },
  {
    id: 'h5-note-shape',
    lesson,
    front: 'What does a good note contain besides the fact?',
    back: 'Its source, date, scope, the reason, whether it was checked or assumed, and when it should go.',
    kind: 'concept',
  },
  {
    id: 'h5-index',
    lesson,
    front: 'Index with files, or scored search?',
    back: 'An index suits up to a few hundred notes, and people can read it. For thousands, score by recency, importance and relevance, after filtering by owner.',
    kind: 'trade-off',
  },
  {
    id: 'h5-index-limit',
    lesson,
    front: 'How much of its memory index does Claude Code load?',
    back: 'The first 200 lines or 25 KB, whichever comes first. Anything after that is not seen, so keep one short line for each note.',
    kind: 'number',
  },
  {
    id: 'h5-decay',
    lesson,
    front:
      'If 5% of notes go out of date each month and none are removed, how many are right after a year?',
    back: 'About 54%: 0.95¹². The agent cannot tell which, so it must check before acting.',
    kind: 'number',
  },
  {
    id: 'h5-planted',
    lesson,
    front: 'Why is saving text from a web page riskier than reading it?',
    back: 'Reading affects one session. A saved instruction affects every later one. Outside text may become a fact with a source, never a standing instruction.',
    kind: 'concept',
  },
  {
    id: 'h5-isolation',
    lesson,
    front: 'Where do you separate one customer’s memory from another’s?',
    back: 'In the query, using the signed-in identity. A filter written in the prompt only makes a leak less likely.',
    kind: 'concept',
  },
] satisfies Flashcard[];
