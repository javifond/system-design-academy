import { readdirSync } from 'node:fs';
import { test } from '@playwright/test';
import { COURSES, LESSONS, type CurriculumLesson } from '../../src/data/curriculum';

// Derived from the lesson files, so a new lesson needs no edits here.
const files = COURSES.flatMap(({ slug }) =>
  readdirSync(new URL(`../../src/content/lessons/${slug}/`, import.meta.url)),
);
const written = new Set(
  files.map((file) => /^\d+-(.+)\.mdx$/.exec(file)?.[1]).filter((slug) => slug !== undefined),
);

/** Slugs of lessons that have content, in curriculum order, course by course. */
export const WRITTEN_SLUGS: readonly string[] = LESSONS.filter((l) => written.has(l.slug)).map(
  (l) => l.slug,
);

/** The first lesson without content yet, in the first course that has one. */
export const FIRST_UNWRITTEN: CurriculumLesson | undefined = LESSONS.find(
  (l) => !written.has(l.slug),
);

/**
 * Skips a test (or, called at file level, a file) whose lesson is still to be written: lessons
 * land one at a time.
 */
export function skipUntilWritten(slug: string): void {
  if (!LESSONS.some((l) => l.slug === slug)) throw new Error(`Unknown lesson slug: ${slug}`);
  test.skip(!written.has(slug), `lesson "${slug}" is not written yet`);
}
