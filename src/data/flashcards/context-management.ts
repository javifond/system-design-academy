import type { Flashcard } from '../schemas';

const lesson = 'context-management';

export default [
  {
    id: 'h3-window',
    lesson,
    front: 'What shares the context window?',
    back: 'Everything in the call: instructions, tool definitions, all earlier messages, tool results and the reply being written.',
    kind: 'concept',
  },
  {
    id: 'h3-context-rot',
    lesson,
    front: 'Why is a bigger window not a fix for a messy one?',
    back: 'Recall falls as the window fills, and text that is related but wrong does extra damage. A bigger window delays the problem and costs more at each step.',
    kind: 'trade-off',
  },
  {
    id: 'h3-load-fetch',
    lesson,
    front: 'Load in advance or fetch on demand?',
    back: 'Load what every step needs. For the rest, give a map of paths and queries and let the agent fetch it. Fetching gives current data, but takes extra steps.',
    kind: 'trade-off',
  },
  {
    id: 'h3-make-room',
    lesson,
    front: 'In what order do you make room in a full window?',
    back: 'Return less from tools, clear old tool results, compact the history, and use a subagent for noisy reading. Gentlest first.',
    kind: 'concept',
  },
  {
    id: 'h3-clearing-saving',
    lesson,
    front: 'How much did clearing old tool results save in Anthropic’s 100-turn search test?',
    back: '84% of tokens, and runs finished that would otherwise have run out of room.',
    kind: 'number',
  },
  {
    id: 'h3-survive',
    lesson,
    front: 'What must survive compaction, and how do you make sure?',
    back: 'The goal, limits, decisions, changed files, failures and next step. Keep the goal and limits in a file that the harness loads again. Do not trust the summary with rules.',
    kind: 'concept',
  },
  {
    id: 'h3-cache-order',
    lesson,
    front: 'How do you order a prompt so that it can be cached?',
    back: 'From most stable to least: tools, instructions, task, history, newest result. A hit needs an exact match from the start, so a clock in the first line ruins it.',
    kind: 'concept',
  },
  {
    id: 'h3-cache-numbers',
    lesson,
    front: 'What does a cached read cost on most Claude models, and how long does an entry live?',
    back: 'A tenth of normal input, or less on some newer models. Five minutes by default, renewed on each use.',
    kind: 'number',
  },
  {
    id: 'h3-subagent',
    lesson,
    front: 'When does a subagent help, and when does it hurt?',
    back: 'It helps with wide reading, because the noise stays in its window. It hurts when the parts must agree with each other, because it sees only what you tell it.',
    kind: 'trade-off',
  },
] satisfies Flashcard[];
