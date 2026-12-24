import type { Flashcard } from '../schemas';

const lesson = 'agent-loop';

export default [
  {
    id: 'h2-one-step',
    lesson,
    front: 'What happens in one step of an agent loop?',
    back: 'The harness sends the context. The model answers with text or tool calls. The harness checks and runs the tools, adds the results to the context, and calls again.',
    kind: 'concept',
  },
  {
    id: 'h2-finished',
    lesson,
    front: 'A reply contains no tool call. Is the task done?',
    back: 'Not necessarily. It says only that the model stopped. Read the stop reason first, because the reply may be cut off, then verify the work.',
    kind: 'concept',
  },
  {
    id: 'h2-four-limits',
    lesson,
    front: 'Which four limits does every unattended run need?',
    back: 'Steps, money or tokens, time, and no progress. All in code. Reaching one is a normal result, with the partial work handed over.',
    kind: 'concept',
  },
  {
    id: 'h2-who-fixes',
    lesson,
    front: 'Transport, model or person: who handles which failure?',
    back: 'Transport: short outages and rate limits. Model: bad arguments, missing files, failing tests. Person: expired credentials, used-up budgets, denied actions.',
    kind: 'trade-off',
  },
  {
    id: 'h2-keep-errors',
    lesson,
    front: 'Why leave failed attempts in the context?',
    back: 'They are evidence. Without them the model is likely to try the same thing again. If they take too much room, replace them with a one-line summary, not with nothing.',
    kind: 'trade-off',
  },
  {
    id: 'h2-reliability',
    lesson,
    front: 'Each step works 99% of the time and nothing is corrected. Do 50 steps all work?',
    back: 'With a probability of about 61%: 0.99⁵⁰. Long runs depend on noticing and repairing mistakes.',
    kind: 'number',
  },
  {
    id: 'h2-input-growth',
    lesson,
    front: 'How does total input grow with the number of steps?',
    back: 'With its square, because each call sends the whole history again. From 20,000 tokens and growing by 2,000 a step, 50 steps send 3.45 million.',
    kind: 'number',
  },
  {
    id: 'h2-resume',
    lesson,
    front:
      'A run crashed after a tool ran but before its result was saved. How do you resume safely?',
    back: 'Read the real state before acting, compare it with the checkpoint, and give each side effect an idempotency key so that a repeat does nothing new.',
    kind: 'concept',
  },
  {
    id: 'h2-parallel',
    lesson,
    front: 'Which tool calls can run at the same time?',
    back: 'Reads. Run calls that change state one after another, or they can conflict. Every call needs a result, even one you skipped.',
    kind: 'concept',
  },
] satisfies Flashcard[];
