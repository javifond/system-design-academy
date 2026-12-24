import type { Flashcard } from '../schemas';

const lesson = 'compute-and-autoscaling';

export default [
  {
    id: 'p5-requests',
    lesson,
    front: 'A cluster uses 40% of its processors and still orders new nodes. Why?',
    back: 'The scheduler and the node autoscaler count requests, not use. When the requests on a node are used up, it is full. You pay for what containers reserve.',
    kind: 'concept',
  },
  {
    id: 'p5-limits',
    lesson,
    front: 'What happens at a processor limit, and at a memory limit?',
    back: 'Processor: the container is held back until the next period, 100 ms by default, so it gets slow. Memory: the kernel may kill the process.',
    kind: 'concept',
  },
  {
    id: 'p5-right-size',
    lesson,
    front: 'How do you choose a request?',
    back: 'A high percentile of measured use plus a margin. The Vertical Pod Autoscaler takes the 90th percentile and adds 15% by default. Make sure that the data contains your real peak.',
    kind: 'number',
  },
  {
    id: 'p5-metric',
    lesson,
    front: 'Which metric should decide the number of copies?',
    back: 'Whatever runs out first. Computing: processor use. Waiting for others: requests in flight. Queue workers: tasks waiting for each copy, from the allowed wait ÷ the time for a task.',
    kind: 'concept',
  },
  {
    id: 'p5-zero',
    lesson,
    front: 'Scale to zero: what can Kubernetes do alone, and what does KEDA add?',
    back: 'Since 1.37 the HPA can go to zero (beta, on by default), for object and external metrics only. KEDA adds connections to many queues and databases, schedules, and one job for each task.',
    kind: 'trade-off',
  },
  {
    id: 'p5-schedule',
    lesson,
    front: 'Everybody arrives at 08:00. Why is a processor target not enough?',
    back: 'It reacts after the load has come, and new nodes take minutes. Raise the floor on a schedule before the crowd, and keep the metric for what you did not expect.',
    kind: 'trade-off',
  },
  {
    id: 'p5-spot',
    lesson,
    front: 'What must a job have before it moves to Spot?',
    back: 'Small pieces with results under fixed names, so that repeating is harmless. Many machine types in all zones. A limited on-demand fallback. The warning is two minutes, best effort.',
    kind: 'concept',
  },
  {
    id: 'p5-arm',
    lesson,
    front: 'An Arm machine costs 15% less. When does it save money?',
    back: 'When it does more than 85% of the work of the other one, measured under your load. Images and native packages must be rebuilt, and agents and sidecars checked.',
    kind: 'number',
  },
  {
    id: 'p5-commit',
    lesson,
    front: 'Why do commitments come last, and how do you find the break-even?',
    back: 'A promise freezes today’s waste. Break-even = price with the plan ÷ price on demand, for example 73.5% of all hours. Use less first, then commit to the floor of the quietest month.',
    kind: 'trade-off',
  },
] satisfies Flashcard[];
