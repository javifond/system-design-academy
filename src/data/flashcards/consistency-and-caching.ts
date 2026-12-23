import type { Flashcard } from '../schemas';
import consistencyPatterns from './topics/consistency-patterns';
import capPacelc from './topics/cap-pacelc';
import cachingStrategiesEviction from './topics/caching-strategies-eviction';

export default [
  ...consistencyPatterns,
  ...capPacelc,
  ...cachingStrategiesEviction,
] satisfies Flashcard[];
