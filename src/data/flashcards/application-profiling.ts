import type { Flashcard } from '../schemas';

const lesson = 'application-profiling';

export default [
  {
    id: 'p2-on-off',
    lesson,
    front: 'A request is slow. How do you tell in a minute whether it works or waits?',
    back: 'Processor time for each request = cores in use × 1,000 ÷ requests a second. Near the duration: it works, so take a profile. Far below: it waits, so follow the calls or look at the event loop.',
    kind: 'number',
  },
  {
    id: 'p2-flame-width',
    lesson,
    front: 'What do width, height and left-to-right order mean in a flame graph?',
    back: 'Width: share of the samples. Height: depth of the calls. Order: nothing, it is alphabetical and not time. The top edge is what was running.',
    kind: 'concept',
  },
  {
    id: 'p2-self-total',
    lesson,
    front: 'Self time vs total time: why can the worst function be missing from the top ten?',
    back: 'Self time is a function’s own code. Total time includes what it calls. Needless work that is spread over hundreds of small functions has almost no self time, and shows only as one wide box.',
    kind: 'trade-off',
  },
  {
    id: 'p2-cpu-io',
    lesson,
    front: 'CPU-bound vs I/O-bound: what helps each?',
    back: 'CPU-bound: less work, or worker threads on free cores. I/O-bound: fewer calls, or calls started together. Threads shorten the time and leave the processor bill as it was.',
    kind: 'trade-off',
  },
  {
    id: 'p2-event-loop',
    lesson,
    front: 'Why watch the maximum of the event loop delay, and not only its p99?',
    back: 'A blocked loop takes no samples, so a long block leaves one large value. In the lesson’s test, 18% of requests waited more than 20 ms while the p99 of the delay said 12 ms.',
    kind: 'concept',
  },
  {
    id: 'p2-snapshots',
    lesson,
    front: 'How do you find a memory leak with heap snapshots?',
    back: 'Warm up, take one, send a known number of requests, take another, and compare. What grew by that number is the suspect. A snapshot stops the process and needs about twice the heap.',
    kind: 'concept',
  },
  {
    id: 'p2-spare-memory',
    lesson,
    front: 'Why can a smaller container cost more?',
    back: 'A full collection costs about the same each time. With less room above the live data it runs more often. Half the spare memory means about twice the processor time for collection.',
    kind: 'trade-off',
  },
  {
    id: 'p2-benchmark',
    lesson,
    front: 'What makes a before-and-after benchmark honest?',
    back: 'Discard the warm-up, use several fresh processes, alternate before and after, and show the spread. If the ranges overlap, say that no difference was found.',
    kind: 'concept',
  },
  {
    id: 'p2-hidden-waste',
    lesson,
    front:
      'Why does wasted processor time not show on the processor graph of an autoscaled service?',
    back: 'The autoscaler holds use at its target, so waste becomes more machines. Watch processor time for each request, and compare it between releases.',
    kind: 'concept',
  },
] satisfies Flashcard[];
