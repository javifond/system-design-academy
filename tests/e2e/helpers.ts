import type { Page } from '@playwright/test';
import { lessonBySlug } from '../../src/data/curriculum';

export const L1 = 'request-path';

/** Dashboard of the foundations course; its plan, cheatsheet and mock pages sit below it. */
export const FOUNDATIONS = '/courses/foundations';
export const HARNESS = '/courses/harness-engineering';

/** Path of a lesson. Written out here, not through `lessonHref`, which needs Astro's environment. */
export function lessonPath(slug: string): string {
  const lesson = lessonBySlug(slug);
  if (!lesson) throw new Error(`Unknown lesson slug: ${slug}`);
  return `/courses/${lesson.course}/lessons/${slug}`;
}

/** A saved progress state with the given lessons' quizzes submitted. */
export function submittedState(
  slugs: readonly string[],
  extra: Record<string, unknown> = {},
): Record<string, unknown> {
  const lessons = Object.fromEntries(
    slugs.map((slug) => [
      slug,
      {
        submitted: {
          at: '2026-12-08T10:00:00.000Z',
          answers: { q1: 'B', q2: 'Answer two.', q3: 'Answer three.' },
          selfScore: { q2: [], q3: [] },
        },
      },
    ]),
  );
  return {
    version: 1,
    lessons,
    cards: {},
    mocks: [],
    plan: { manualChecked: [] },
    settings: { skipLock: false, theme: 'system' },
    ...extra,
  };
}

/** Write saved progress, then open `path` so the page starts from it. */
export async function seed(page: Page, state: unknown, path: string): Promise<void> {
  await page.goto('/404');
  await page.evaluate((json) => {
    localStorage.setItem('sda:v1', json);
  }, JSON.stringify(state));
  await page.goto(path);
}
