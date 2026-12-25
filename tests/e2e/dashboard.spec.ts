import { writeFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';
import { getCourse } from '../../src/data/curriculum';
import { FOUNDATIONS, lessonPath } from './helpers';
import { FIRST_UNWRITTEN, WRITTEN_SLUGS, skipUntilWritten } from './written';

const LESSONS = getCourse('foundations').lessons;
const [L1, L2, L3] = LESSONS.map((lesson) => lesson.slug) as [string, string, string];
const TOTAL = String(LESSONS.length);

const submittedL1 = {
  version: 1,
  lessons: {
    [L1]: {
      submitted: {
        at: '2026-12-08T10:00:00.000Z',
        answers: { q1: 'B', q2: 'Retry storm.', q3: 'Use a CDN.' },
        selfScore: { q2: [], q3: [] },
      },
    },
  },
  cards: {},
  mocks: [],
  plan: { manualChecked: [] },
  settings: { skipLock: false, theme: 'system' },
};

async function seed(page: Page, state: unknown, path = FOUNDATIONS): Promise<void> {
  await page.goto(path);
  await page.evaluate((json) => {
    localStorage.setItem('sda:v1', json);
  }, JSON.stringify(state));
  await page.reload();
}

const submittedWritten = {
  ...submittedL1,
  lessons: Object.fromEntries(WRITTEN_SLUGS.map((slug) => [slug, submittedL1.lessons[L1]])),
};

const progress = (page: Page) => page.locator('[data-overall-progress]');
/** A course's card on the academy home page. */
const card = (page: Page, course: string) => page.locator(`[data-course="${course}"]`);
const strictOrder = (page: Page) => page.getByRole('switch', { name: 'Strict order' });
/** Lesson 1 done, by a learner who has turned strict order on. */
const strictL1 = { ...submittedL1, settings: { ...submittedL1.settings, strictOrder: true } };

test('a fresh visit shows no progress and Continue goes to lesson 1', async ({ page }) => {
  await page.goto(FOUNDATIONS);
  await expect(progress(page)).toContainText(`0/${TOTAL}`);
  await expect(page.getByRole('link', { name: /^Continue/ })).toHaveAttribute(
    'href',
    lessonPath(L1),
  );
});

test('after lesson 1, Continue goes to lesson 2', async ({ page }) => {
  skipUntilWritten(L2);
  await seed(page, submittedL1);
  await expect(progress(page)).toContainText(`1/${TOTAL}`);
  await expect(page.getByRole('link', { name: /^Continue/ })).toHaveAttribute(
    'href',
    lessonPath(L2),
  );
});

test('when the next lesson is not written yet, Continue is disabled and says so', async ({
  page,
}) => {
  if (!FIRST_UNWRITTEN) {
    test.skip(true, 'every lesson is written');
    return;
  }
  const { course, number, slug } = FIRST_UNWRITTEN;
  await seed(page, submittedWritten, `/courses/${course}`);
  await expect(progress(page)).toContainText(`${String(number - 1)}/9`);
  await expect(page.getByRole('button', { name: /^Continue/ })).toBeDisabled();
  await expect(page.getByText(`Lesson ${String(number)} arrives in a later phase`)).toBeVisible();
  await expect(page.locator(`[data-map-lesson="${slug}"]`)).toHaveAttribute(
    'data-state',
    'unwritten',
  );
  await page.goto('/');
  await expect(card(page, course)).toContainText(
    `Lesson ${String(number)} arrives in a later phase`,
  );
});

test('the milestone map shows each lesson state', async ({ page }) => {
  await seed(page, strictL1);
  const map = page.getByRole('region', { name: 'Your route' });
  await expect(map.locator(`[data-map-lesson="${L1}"]`)).toHaveAttribute('data-state', 'done');
  await expect(map.locator(`[data-map-lesson="${L2}"]`)).toHaveAttribute(
    'data-state',
    WRITTEN_SLUGS.includes(L2) ? 'open' : 'unwritten',
  );
  await expect(map.locator(`[data-map-lesson="${L3}"]`)).toHaveAttribute(
    'data-state',
    WRITTEN_SLUGS.includes(L3) ? 'locked' : 'unwritten',
  );
  await map.locator(`[data-map-lesson="${L1}"]`).focus();
  await expect(page.getByRole('tooltip')).toContainText('Narrate a click');
});

test('with every lesson submitted, the dashboard says the course is finished', async ({ page }) => {
  await seed(page, {
    ...submittedL1,
    lessons: Object.fromEntries(LESSONS.map((lesson) => [lesson.slug, submittedL1.lessons[L1]])),
  });
  await expect(progress(page)).toContainText(`${TOTAL}/${TOTAL}`);
  await expect(page.getByText(`You have finished all ${TOTAL} lessons.`)).toBeVisible();
  await expect(page.getByRole('link', { name: /^Continue/ })).toHaveCount(0);
});

test('Strict order, set on the home page, locks lesson 2 until it is turned off again', async ({
  page,
}) => {
  const lesson2 = page
    .getByRole('complementary', { name: 'Curriculum' })
    .locator(`[data-lesson-slug="${L2}"]`);
  await page.goto(FOUNDATIONS);
  await expect(lesson2).toHaveAttribute('data-status', 'open');
  for (const [checked, status] of [
    ['true', 'locked'],
    ['false', 'open'],
  ] as const) {
    await page.goto('/#settings');
    await strictOrder(page).click();
    await expect(strictOrder(page)).toHaveAttribute('aria-checked', checked);
    await page.goto(FOUNDATIONS);
    await expect(lesson2).toHaveAttribute('data-status', status);
  }
});

test('the home page shows each course’s own progress and next lesson', async ({ page }) => {
  await seed(page, submittedL1, '/');
  await expect(card(page, 'foundations')).toContainText('1/9 lessons done');
  await expect(
    card(page, 'foundations').getByRole('link', { name: /^Continue with Lesson 2/ }),
  ).toHaveAttribute('href', lessonPath(L2));
  await expect(card(page, 'harness-engineering')).toContainText('0/9 lessons done');
});

test('in strict order, finishing a lesson unlocks the next one in its own course only', async ({
  page,
}) => {
  await page.goto('/courses/harness-engineering');
  const status = (slug: string) =>
    page.getByRole('complementary', { name: 'Curriculum' }).locator(`[data-lesson-slug="${slug}"]`);
  await expect(status('prompt-context-harness')).toHaveAttribute('data-status', 'open');
  await seed(page, strictL1, '/courses/harness-engineering');
  await expect(status('prompt-context-harness')).toHaveAttribute('data-status', 'open');
  await expect(status('agent-loop')).toHaveAttribute('data-status', 'locked');
  await page.goto(FOUNDATIONS);
  await expect(status(L2)).toHaveAttribute('data-status', 'open');
  await expect(status(L3)).toHaveAttribute('data-status', 'locked');
});

for (const course of [
  'application-security',
  'testing-deployment',
  'observability',
  'performance-finops',
  'security-testing',
] as const) {
  test(`in strict order, ${course} opens at its own lesson 1, whatever is done elsewhere`, async ({
    page,
  }) => {
    const [first, second] = getCourse(course).lessons.map((l) => l.slug) as [string, string];
    const status = (slug: string) =>
      page
        .getByRole('complementary', { name: 'Curriculum' })
        .locator(`[data-lesson-slug="${slug}"]`);
    await seed(page, strictL1, `/courses/${course}`);
    await expect(progress(page)).toContainText(`0/${TOTAL}`);
    await expect(status(first)).toHaveAttribute('data-status', 'open');
    await expect(status(second)).toHaveAttribute('data-status', 'locked');

    await page.goto(lessonPath(first));
    const quiz = page.locator('#quiz');
    await quiz.scrollIntoViewIfNeeded();
    await quiz.getByRole('radio').first().check();
    for (const answer of await quiz.getByRole('textbox').all()) await answer.fill('An answer.');
    await quiz.getByRole('button', { name: 'Submit answers' }).click();
    await expect(quiz.locator('[data-quiz-state="submitted"]')).toBeVisible();
    await expect(status(second)).toHaveAttribute('data-status', 'open');
  });
}

test('export, reset, rejected import, then import restores progress', async ({
  page,
}, testInfo) => {
  await seed(page, submittedL1, '/');
  await expect(card(page, 'foundations')).toContainText(`1/${TOTAL}`);

  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export progress' }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/^sda-progress-\d{4}-\d{2}-\d{2}\.json$/);
  const saved = testInfo.outputPath('progress.json');
  await download.saveAs(saved);

  await page.getByRole('button', { name: 'Reset progress' }).click();
  const resetDialog = page.getByRole('dialog', { name: 'Reset all progress?' });
  await expect(resetDialog).toBeVisible();
  await resetDialog.getByRole('button', { name: 'Reset progress' }).click();
  await expect(resetDialog).toBeHidden();
  await expect(card(page, 'foundations')).toContainText(`0/${TOTAL}`);

  const bad = testInfo.outputPath('bad.json');
  await writeFile(bad, '{"version":7}');
  await page.getByLabel('Import progress').setInputFiles(bad);
  await expect(page.getByRole('alert')).toContainText('Unsupported progress version: 7');
  await expect(card(page, 'foundations')).toContainText(`0/${TOTAL}`);

  await page.getByLabel('Import progress').setInputFiles(saved);
  const replaceDialog = page.getByRole('dialog', { name: 'Replace your current progress?' });
  await replaceDialog.getByRole('button', { name: 'Replace progress' }).click();
  await expect(card(page, 'foundations')).toContainText(`1/${TOTAL}`);
  await expect(page.getByRole('alert')).toHaveCount(0);

  await page.reload();
  await expect(card(page, 'foundations')).toContainText(`1/${TOTAL}`);
});

test('cancelling a reset keeps progress', async ({ page }) => {
  await seed(page, submittedL1, '/');
  await page.getByRole('button', { name: 'Reset progress' }).click();
  await page
    .getByRole('dialog', { name: 'Reset all progress?' })
    .getByRole('button', { name: 'Cancel' })
    .click();
  await expect(card(page, 'foundations')).toContainText(`1/${TOTAL}`);
});
