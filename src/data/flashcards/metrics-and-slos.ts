import type { Flashcard } from '../schemas';

const lesson = 'metrics-and-slos';

export default [
  {
    id: 'o3-types',
    lesson,
    front: 'Counter, gauge, histogram: what does each one lose?',
    back: 'Counter: which event, and the exact moment. Gauge: everything between two scrapes. Histogram: the exact value, because you know only the bucket.',
    kind: 'concept',
  },
  {
    id: 'o3-rate',
    lesson,
    front: 'Why take `rate()` of each server first, and the sum afterwards?',
    back: '`rate()` corrects a restart when it sees a counter fall. In a sum over servers, the fall is hidden, so it cannot be corrected.',
    kind: 'concept',
  },
  {
    id: 'o3-range',
    lesson,
    front: 'How long should the range of a `rate()` be?',
    back: 'It needs at least two samples. Grafana’s automatic range covers at least four scrape intervals, so that a missed scrape leaves no gap.',
    kind: 'number',
  },
  {
    id: 'o3-interpolation',
    lesson,
    front: 'How does Prometheus get a p99 from a classic histogram?',
    back: 'It finds the bucket with that rank, and assumes that the values are spread evenly over it. The error can be as large as the bucket is wide.',
    kind: 'concept',
  },
  {
    id: 'o3-ceiling',
    lesson,
    front: 'The p99 is a flat line, exactly on the highest bucket boundary. What does that mean?',
    back: 'It is off the scale. The true value is above that boundary, and nobody knows how far. The sum divided by the count still gives a correct average.',
    kind: 'concept',
  },
  {
    id: 'o3-average',
    lesson,
    front: 'Why can you not average the p99 of several servers or minutes?',
    back: 'A percentile does not say how many requests it stands for. Add up the buckets first, then estimate one percentile.',
    kind: 'trade-off',
  },
  {
    id: 'o3-cardinality',
    lesson,
    front: 'What does Prometheus advise about the cardinality of a metric?',
    back: 'Try to keep it below 10. Over 100, or if it could grow that large, look for another solution. A customer ID belongs in an event.',
    kind: 'number',
  },
  {
    id: 'o3-red-use',
    lesson,
    front: 'RED or USE?',
    back: 'RED for a service: rate, errors, duration. It says whether callers are served well. USE for a resource: utilisation, saturation, errors. It says what is full.',
    kind: 'trade-off',
  },
  {
    id: 'o3-slo-query',
    lesson,
    front: 'How do you turn a latency SLO into a query that does not guess?',
    back: 'Good events divided by valid events. Put a bucket boundary exactly at the limit, and count a fast error as bad.',
    kind: 'concept',
  },
] satisfies Flashcard[];
