import { readdirSync } from 'node:fs';
import { LESSONS, type CurriculumLesson } from '../../src/data/curriculum';

// Derived from the lesson files, so each week (and each parallel-week worktree) needs no edits here.
const files = readdirSync(new URL('../../src/content/lessons/', import.meta.url));
const written = new Set(
  files.map((file) => /^\d+-(.+)\.mdx$/.exec(file)?.[1]).filter((slug) => slug !== undefined),
);

/** Slugs of lessons that have content, in curriculum order. */
export const WRITTEN_SLUGS: readonly string[] = LESSONS.filter((l) => written.has(l.slug)).map(
  (l) => l.slug,
);

/** The first curriculum lesson without content yet. */
export const FIRST_UNWRITTEN: CurriculumLesson | undefined = LESSONS.find(
  (l) => !written.has(l.slug),
);
