import type { Flashcard } from '../schemas';
import monolithVsMicroservices from './topics/monolith-vs-microservices';
import eventDrivenQueues from './topics/event-driven-queues';

export default [...monolithVsMicroservices, ...eventDrivenQueues] satisfies Flashcard[];
