import type { Flashcard } from '../schemas';

const lesson = 'observability-and-cost';

export default [
  {
    id: 'h8-trace',
    lesson,
    front: 'What is in a trace of an agent run?',
    back: 'One tree for each run, with a span for each model call, tool call and check. Each has times, sizes, results and errors; the run has its cost, why it stopped, and the versions of model, prompt, tools and harness.',
    kind: 'concept',
  },
  {
    id: 'h8-four-prices',
    lesson,
    front: 'Which four prices make up token cost?',
    back: 'New input, cache writes, cache reads and output. For Claude Sonnet 5.6 in December 2026: $2, $2.50, $0.10 and $10 for each million.',
    kind: 'number',
  },
  {
    id: 'h8-broken-cache',
    lesson,
    front: 'What does a broken cache do to the cost of a 50-step run?',
    back: 'In the lesson’s example, from $0.88 to $8.88. It is worse than no cache ($7.15), because each step pays the higher write price.',
    kind: 'number',
  },
  {
    id: 'h8-gpu-cost',
    lesson,
    front: 'How do you calculate cost for each token on your own GPUs?',
    back: 'Price of an hour ÷ tokens produced in that hour. Idle time is the largest cost: at 20% busy, each token costs five times more.',
    kind: 'number',
  },
  {
    id: 'h8-kv-cache',
    lesson,
    front: 'Why are long agent contexts hard on a GPU server?',
    back: 'Each active request holds the state of all its tokens in GPU memory (the KV cache). When that memory is full, fewer requests run together, and throughput falls.',
    kind: 'concept',
  },
  {
    id: 'h8-unit',
    lesson,
    front: 'What is the best single cost number for an agent?',
    back: 'Cost of an accepted task: all runs, including failed ones, plus review time, divided by tasks accepted. Report the range too.',
    kind: 'concept',
  },
  {
    id: 'h8-saving-order',
    lesson,
    front: 'In what order do you lower the cost?',
    back: 'Stop waste, repair the cache, send less, smaller model for some steps, batch what can wait, fewer agents. The first three do not lower quality.',
    kind: 'concept',
  },
  {
    id: 'h8-alerts',
    lesson,
    front: 'Why is an alert on total tokens not enough?',
    back: 'A broken cache leaves the total unchanged while the cost rises tenfold. Alert on the cached share and on cost for each accepted task.',
    kind: 'concept',
  },
  {
    id: 'h8-token-or-gpu',
    lesson,
    front: 'Pay for tokens, or run your own GPUs?',
    back: 'Tokens for changing load and the strongest models. Own GPUs for steady high load, a model that is good enough, or strict data rules. Include the team that runs them.',
    kind: 'trade-off',
  },
] satisfies Flashcard[];
