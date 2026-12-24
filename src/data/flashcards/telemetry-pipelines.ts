import type { Flashcard } from '../schemas';

const lesson = 'telemetry-pipelines';

export default [
  {
    id: 'o5-head-tail',
    lesson,
    front: 'Head sampling vs tail sampling?',
    back: 'Head: decided at the start from the trace ID. Cheap, and blind to failures. Tail: decided after a wait, from the whole trace. It can keep every failure, but needs memory, and all spans in one place.',
    kind: 'trade-off',
  },
  {
    id: 'o5-one-percent',
    lesson,
    front:
      'You keep 1% of traces. How many failures of one kind must happen before you can expect to see one?',
    back: 'About 300, for 95% certainty. With 100 failures, the chance of having none is 37%. So an empty search rules out nothing.',
    kind: 'number',
  },
  {
    id: 'o5-count-first',
    lesson,
    front: 'Why must metrics be made before sampling?',
    back: 'A sampler that prefers failures makes every average wrong. Counted first, the graph is true, and the sample only provides examples.',
    kind: 'concept',
  },
  {
    id: 'o5-weight',
    lesson,
    front: 'How do you get a correct count from sampled rows?',
    back: 'Store the sample rate with each row. A row kept with a chance of 1 in 100 has a weight of 100. Add up the weights, not the rows.',
    kind: 'concept',
  },
  {
    id: 'o5-memory',
    lesson,
    front: 'How much memory does tail sampling need?',
    back: 'New traces a second × seconds of waiting × spans × size. 2,000 × 30 × 20 × 1 KB = 1.2 GB, and 60,000 traces, which is more than the default limit of 50,000.',
    kind: 'number',
  },
  {
    id: 'o5-never-stop',
    lesson,
    front: 'The storage for telemetry is down. What should the service do?',
    back: 'Go on working. It keeps a limited queue in memory, then drops, and counts what it dropped. The exception is the audit log, which may not lose entries.',
    kind: 'concept',
  },
  {
    id: 'o5-same-place',
    lesson,
    front: 'Why does tail sampling need two layers of Collectors when it grows?',
    back: 'All spans of a trace must reach the same one. The first layer sends each trace by its ID, and the second decides. An ordinary load balancer splits the trace.',
    kind: 'concept',
  },
  {
    id: 'o5-hash',
    lesson,
    front: 'Is a hashed telephone number anonymous?',
    back: 'No. All possible numbers can be hashed and compared. A key stops others from doing that, but the same person still gets the same value. Better: do not record it.',
    kind: 'concept',
  },
  {
    id: 'o5-heartbeat',
    lesson,
    front: 'The Collector is running, and its counters look fine. What is still not proven?',
    back: 'That a record can be found in the storage. Send a test trace every minute, search for it at the other end, and raise the alarm from outside when it is missing.',
    kind: 'concept',
  },
] satisfies Flashcard[];
