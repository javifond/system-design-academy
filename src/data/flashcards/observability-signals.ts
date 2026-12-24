import type { Flashcard } from '../schemas';

const lesson = 'observability-signals';

export default [
  {
    id: 'o1-two-kinds',
    lesson,
    front: 'Monitoring vs observability?',
    back: 'Monitoring watches for failures that you predicted, with numbers chosen in advance. Observability lets you ask a new question about production without shipping new code. You need both.',
    kind: 'trade-off',
  },
  {
    id: 'o1-four-questions',
    lesson,
    front: 'Which question does each of the four signals answer?',
    back: 'Metrics: is something wrong, and since when? Events: for whom? Traces: in which service and step? Profiles: in which function?',
    kind: 'concept',
  },
  {
    id: 'o1-sums',
    lesson,
    front: 'Why can a dashboard not answer every question?',
    back: 'It shows sums, and a sum forgets what it was made of. You can calculate an average from events, but never the events from an average.',
    kind: 'concept',
  },
  {
    id: 'o1-p99',
    lesson,
    front: 'The p99 has not moved. Can customers still be suffering?',
    back: 'Yes. A p99 is silent about up to 1 request in 100. If one customer sends 0.4% of the traffic, all their requests can be slow without moving it.',
    kind: 'number',
  },
  {
    id: 'o1-growth',
    lesson,
    front: 'What makes the cost of each signal grow?',
    back: 'Metrics: the number of label combinations, not traffic. Events: requests × size. Traces: requests × steps. Profiles: the number of processes.',
    kind: 'trade-off',
  },
  {
    id: 'o1-profile-kind',
    lesson,
    front: 'When does a processor profile look healthy although requests are slow?',
    back: 'When they are waiting, for example for a database or a free connection. Code that waits does not run, so it does not appear. Use a trace, or a wall-clock profile.',
    kind: 'concept',
  },
  {
    id: 'o1-dapper-cost',
    lesson,
    front: 'What did it cost Google’s Dapper to record every web search in 2010?',
    back: '16.3% more latency on average. At 1 in 16 or fewer, the effect was within the error of the measurement.',
    kind: 'number',
  },
  {
    id: 'o1-keys',
    lesson,
    front: 'What do you need to move from one signal to the next?',
    back: 'The same service name and version on every signal, the trace ID in every event, and exemplars: example trace IDs stored beside a metric.',
    kind: 'concept',
  },
  {
    id: 'o1-outside',
    lesson,
    front: 'Which failure is invisible to all four signals, and what finds it?',
    back: 'A request that never arrived, for example after a DNS mistake. A probe from outside and an alert on missing traffic find it.',
    kind: 'concept',
  },
] satisfies Flashcard[];
