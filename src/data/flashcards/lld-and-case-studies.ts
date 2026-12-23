import type { Flashcard } from '../schemas';
import structuralDesignPatterns from './topics/structural-design-patterns';
import caseStudies from './topics/case-studies';

export default [...structuralDesignPatterns, ...caseStudies] satisfies Flashcard[];
