import type { Flashcard } from '../schemas';
import latencyVsThroughput from './topics/latency-vs-throughput';
import availabilitySlaMath from './topics/availability-sla-math';
import scalingLoadBalancers from './topics/scaling-load-balancers';

export default [
  ...latencyVsThroughput,
  ...availabilitySlaMath,
  ...scalingLoadBalancers,
] satisfies Flashcard[];
