import { readdirSync } from 'node:fs';
import { test } from '@playwright/test';
import { LESSONS, type CurriculumLesson } from '../../src/data/curriculum';

// Derived from the lesson files, so a new lesson needs no edits here.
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

/**
 * Skips a test (or, called at file level, a file) whose lesson is still to be written: the nine
 * condensed lessons land one at a time, and each brings its widget back.
 */
export function skipUntilWritten(slug: string): void {
  if (!LESSONS.some((l) => l.slug === slug)) throw new Error(`Unknown lesson slug: ${slug}`);
  test.skip(!written.has(slug), `lesson "${slug}" is not written yet`);
}
