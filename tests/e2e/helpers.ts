import type { Page } from '@playwright/test';

export const L1 = 'client-server-request-lifecycle';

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
