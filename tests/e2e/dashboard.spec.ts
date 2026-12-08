import { writeFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';

const L1 = 'client-server-request-lifecycle';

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

// Weeks 1–2 (lessons 1–9) are written; lesson 10 is the first one that is not.
const WRITTEN = [
  L1,
  'http-https',
  'dns',
  'latency-vs-throughput',
  'availability-sla-math',
  'rest-design-status-codes',
  'graphql-vs-grpc',
  'api-gateways-bff',
  'long-polling-websockets-sse',
];
const submittedWritten = {
  ...submittedL1,
  lessons: Object.fromEntries(WRITTEN.map((slug) => [slug, submittedL1.lessons[L1]])),
};

const progress = (page: Page) => page.locator('[data-overall-progress]');
const skipLock = (page: Page) => page.getByRole('switch', { name: 'Skip lock' });

test('a fresh visit shows 0/26 and Continue goes to lesson 1', async ({ page }) => {
  await page.goto('/');
  await expect(progress(page)).toContainText('0/26');
  await expect(page.getByRole('link', { name: /^Continue/ })).toHaveAttribute(
    'href',
    `/lessons/${L1}`,
  );
});

test('after lesson 1, Continue goes to lesson 2', async ({ page }) => {
  await seed(page, submittedL1);
  await expect(progress(page)).toContainText('1/26');
  await expect(page.getByRole('link', { name: /^Continue/ })).toHaveAttribute(
    'href',
    '/lessons/http-https',
  );
});

test('when the next lesson is not written yet, Continue is disabled and says so', async ({
  page,
}) => {
  await seed(page, submittedWritten);
  await expect(progress(page)).toContainText('9/26');
  await expect(page.getByRole('button', { name: /^Continue/ })).toBeDisabled();
  await expect(page.getByText('Lesson 10 arrives in a later phase')).toBeVisible();
});

test('the milestone map shows each lesson state', async ({ page }) => {
  await seed(page, submittedL1);
  const map = page.getByRole('region', { name: 'Your route' });
  await expect(map.locator(`[data-map-lesson="${L1}"]`)).toHaveAttribute('data-state', 'done');
  await expect(map.locator('[data-map-lesson="http-https"]')).toHaveAttribute('data-state', 'open');
  await expect(map.locator('[data-map-lesson="dns"]')).toHaveAttribute('data-state', 'locked');
  await expect(map.locator('[data-map-lesson="rest-design-status-codes"]')).toHaveAttribute(
    'data-state',
    'locked',
  );
  await expect(map.locator('[data-map-lesson="relational-model-indexes"]')).toHaveAttribute(
    'data-state',
    'unwritten',
  );
  await map.locator(`[data-map-lesson="${L1}"]`).focus();
  await expect(page.getByRole('tooltip')).toContainText('Narrate a request');
});

test('Skip lock opens lesson 2 in the sidebar', async ({ page }) => {
  await page.goto('/');
  const lesson2 = page
    .getByRole('complementary', { name: 'Curriculum' })
    .locator('[data-lesson-slug="http-https"]');
  await expect(lesson2).toHaveAttribute('data-status', 'locked');
  await skipLock(page).click();
  await expect(skipLock(page)).toHaveAttribute('aria-checked', 'true');
  await expect(lesson2).toHaveAttribute('data-status', 'open');
});

test('export, reset, rejected import, then import restores progress', async ({
  page,
}, testInfo) => {
  await seed(page, submittedL1);
  await expect(progress(page)).toContainText('1/26');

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
  await expect(progress(page)).toContainText('0/26');

  const bad = testInfo.outputPath('bad.json');
  await writeFile(bad, '{"version":7}');
  await page.getByLabel('Import progress').setInputFiles(bad);
  await expect(page.getByRole('alert')).toContainText('Unsupported progress version: 7');
  await expect(progress(page)).toContainText('0/26');

  await page.getByLabel('Import progress').setInputFiles(saved);
  const replaceDialog = page.getByRole('dialog', { name: 'Replace your current progress?' });
  await replaceDialog.getByRole('button', { name: 'Replace progress' }).click();
  await expect(progress(page)).toContainText('1/26');
  await expect(page.getByRole('alert')).toHaveCount(0);

  await page.reload();
  await expect(progress(page)).toContainText('1/26');
});

test('cancelling a reset keeps progress', async ({ page }) => {
  await seed(page, submittedL1);
  await page.getByRole('button', { name: 'Reset progress' }).click();
  await page
    .getByRole('dialog', { name: 'Reset all progress?' })
    .getByRole('button', { name: 'Cancel' })
    .click();
  await expect(progress(page)).toContainText('1/26');
});
