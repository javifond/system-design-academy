import { writeFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';
import { LESSONS } from '../../src/data/curriculum';
import { FIRST_UNWRITTEN, WRITTEN_SLUGS, skipUntilWritten } from './written';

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

async function seed(page: Page, state: unknown): Promise<void> {
  await page.goto('/');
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
const skipLock = (page: Page) => page.getByRole('switch', { name: 'Skip lock' });

test('a fresh visit shows no progress and Continue goes to lesson 1', async ({ page }) => {
  await page.goto('/');
  await expect(progress(page)).toContainText(`0/${TOTAL}`);
  await expect(page.getByRole('link', { name: /^Continue/ })).toHaveAttribute(
    'href',
    `/lessons/${L1}`,
  );
});

test('after lesson 1, Continue goes to lesson 2', async ({ page }) => {
  skipUntilWritten(L2);
  await seed(page, submittedL1);
  await expect(progress(page)).toContainText(`1/${TOTAL}`);
  await expect(page.getByRole('link', { name: /^Continue/ })).toHaveAttribute(
    'href',
    `/lessons/${L2}`,
  );
});

test('when the next lesson is not written yet, Continue is disabled and says so', async ({
  page,
}) => {
  test.skip(FIRST_UNWRITTEN === undefined, 'every lesson is written');
  await seed(page, submittedWritten);
  await expect(progress(page)).toContainText(`${String(WRITTEN_SLUGS.length)}/${TOTAL}`);
  await expect(page.getByRole('button', { name: /^Continue/ })).toBeDisabled();
  await expect(
    page.getByText(`Lesson ${String(FIRST_UNWRITTEN?.number)} arrives in a later phase`),
  ).toBeVisible();
});

test('the milestone map shows each lesson state', async ({ page }) => {
  await seed(page, submittedL1);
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

test('the milestone map marks the first unwritten lesson', async ({ page }) => {
  test.skip(FIRST_UNWRITTEN === undefined, 'every lesson is written');
  await seed(page, submittedL1);
  const map = page.getByRole('region', { name: 'Your route' });
  await expect(map.locator(`[data-map-lesson="${String(FIRST_UNWRITTEN?.slug)}"]`)).toHaveAttribute(
    'data-state',
    'unwritten',
  );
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

test('Skip lock opens lesson 2 in the sidebar', async ({ page }) => {
  await page.goto('/');
  const lesson2 = page
    .getByRole('complementary', { name: 'Curriculum' })
    .locator(`[data-lesson-slug="${L2}"]`);
  await expect(lesson2).toHaveAttribute('data-status', 'locked');
  await skipLock(page).click();
  await expect(skipLock(page)).toHaveAttribute('aria-checked', 'true');
  await expect(lesson2).toHaveAttribute('data-status', 'open');
});

test('export, reset, rejected import, then import restores progress', async ({
  page,
}, testInfo) => {
  await seed(page, submittedL1);
  await expect(progress(page)).toContainText(`1/${TOTAL}`);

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
  await expect(progress(page)).toContainText(`0/${TOTAL}`);

  const bad = testInfo.outputPath('bad.json');
  await writeFile(bad, '{"version":7}');
  await page.getByLabel('Import progress').setInputFiles(bad);
  await expect(page.getByRole('alert')).toContainText('Unsupported progress version: 7');
  await expect(progress(page)).toContainText(`0/${TOTAL}`);

  await page.getByLabel('Import progress').setInputFiles(saved);
  const replaceDialog = page.getByRole('dialog', { name: 'Replace your current progress?' });
  await replaceDialog.getByRole('button', { name: 'Replace progress' }).click();
  await expect(progress(page)).toContainText(`1/${TOTAL}`);
  await expect(page.getByRole('alert')).toHaveCount(0);

  await page.reload();
  await expect(progress(page)).toContainText(`1/${TOTAL}`);
});

test('cancelling a reset keeps progress', async ({ page }) => {
  await seed(page, submittedL1);
  await page.getByRole('button', { name: 'Reset progress' }).click();
  await page
    .getByRole('dialog', { name: 'Reset all progress?' })
    .getByRole('button', { name: 'Cancel' })
    .click();
  await expect(progress(page)).toContainText(`1/${TOTAL}`);
});
