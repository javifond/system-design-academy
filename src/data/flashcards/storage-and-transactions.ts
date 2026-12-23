import type { Flashcard } from '../schemas';
import relationalModelIndexes from './topics/relational-model-indexes';
import acidIsolationLevels from './topics/acid-isolation-levels';
import documentWideColumnKeyValue from './topics/document-wide-column-key-value';
import choosingADatabase from './topics/choosing-a-database';

export default [
  ...relationalModelIndexes,
  ...acidIsolationLevels,
  ...documentWideColumnKeyValue,
  ...choosingADatabase,
] satisfies Flashcard[];
