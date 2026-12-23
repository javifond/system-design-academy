import type { Flashcard } from '../schemas';
import availabilityPatterns from './topics/availability-patterns';
import resiliencyCircuitBreakers from './topics/resiliency-circuit-breakers';

export default [...availabilityPatterns, ...resiliencyCircuitBreakers] satisfies Flashcard[];
