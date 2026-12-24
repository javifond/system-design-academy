import { expect, test, type Page } from '@playwright/test';
import { FOUNDATIONS, seed, submittedState } from './helpers';

const HLD = 'live-match-updates';
const MIN = 60_000;

const running = (page: Page) => page.locator('[data-mock-running]');
const results = (page: Page) => page.locator('[data-mock-results]');
const currentPhase = (page: Page) => running(page).locator('[aria-current="step"]');

function withAttempt(attempt: Record<string, unknown>): Record<string, unknown> {
  return submittedState([], { mocks: [{ id: HLD, notes: {}, ...attempt }] });
}

async function savedMocks(
  page: Page,
): Promise<{ id: string; notes: Record<string, string>; endedAt?: string }[]> {
  return page.evaluate(() => {
    const saved = JSON.parse(localStorage.getItem('sda:v1') ?? '{}') as { mocks?: [] };
    return saved.mocks ?? [];
  });
}

test('starting an interview shows the prompt, a 45-minute timer and the first phase; notes survive a reload', async ({
  page,
}) => {
  await page.goto(`${FOUNDATIONS}/mock`);
  await page
    .locator(`[data-mock="${HLD}"]`)
    .getByRole('button', { name: 'Start interview' })
    .click();
  await expect(running(page)).toBeVisible();
  await expect(page.getByRole('timer', { name: 'Time left' })).toHaveText(/^(45:00|44:5\d)$/);
  await expect(currentPhase(page)).toContainText('Requirements');

  await page
    .getByRole('textbox', { name: 'Notes for Requirements' })
    .fill('Read heavy; p99 under 2 s');
  await page.waitForTimeout(600); // notes debounce
  await page.reload();
  await expect(page.getByRole('textbox', { name: 'Notes for Requirements' })).toHaveValue(
    'Read heavy; p99 under 2 s',
  );
  const mocks = await savedMocks(page);
  expect(mocks).toHaveLength(1);
  expect(mocks[0]?.notes.requirements).toBe('Read heavy; p99 under 2 s');
});

test('notes typed just before leaving the page are kept', async ({ page }) => {
  await seed(
    page,
    withAttempt({ startedAt: new Date(Date.now() - MIN).toISOString() }),
    `${FOUNDATIONS}/mock`,
  );
  await page.getByRole('textbox', { name: 'Notes for Requirements' }).fill('typed then left');
  await page.goto('/404'); // no wait for the debounce
  await page.goto(`${FOUNDATIONS}/mock`);
  await expect(page.getByRole('textbox', { name: 'Notes for Requirements' })).toHaveValue(
    'typed then left',
  );
});

test('the phase follows the clock and the change is announced', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-08T10:00:00') });
  await page.goto(`${FOUNDATIONS}/mock`);
  await page
    .locator(`[data-mock="${HLD}"]`)
    .getByRole('button', { name: 'Start interview' })
    .click();
  await expect(currentPhase(page)).toContainText('Requirements');
  await page.clock.fastForward('05:01');
  await expect(currentPhase(page)).toContainText('Estimation');
  await expect(page.locator('[data-phase-announcer]')).toContainText('Estimation');
  await expect(page.getByRole('textbox', { name: 'Notes for Estimation' })).toBeVisible();
});

test('typing across a phase boundary keeps the notes box on its phase until you switch', async ({
  page,
}) => {
  await page.clock.install({ time: new Date('2026-12-08T10:00:00') });
  await page.goto(`${FOUNDATIONS}/mock`);
  await page
    .locator(`[data-mock="${HLD}"]`)
    .getByRole('button', { name: 'Start interview' })
    .click();
  await page.getByRole('textbox', { name: 'Notes for Requirements' }).fill('Who watches');
  await page.clock.fastForward('05:01');
  await expect(currentPhase(page)).toContainText('Estimation');
  const box = page.getByRole('textbox', { name: 'Notes for Requirements' });
  await expect(box).toBeFocused();
  await page.keyboard.type(' and how many');
  await expect(box).toHaveValue('Who watches and how many');
  await page.getByRole('button', { name: 'Go to Estimation notes' }).click();
  await expect(page.getByRole('textbox', { name: 'Notes for Estimation' })).toBeVisible();
});

test('keyboard focus moves into the interview on Start and back to the prompt after Discard', async ({
  page,
}) => {
  await page.goto(`${FOUNDATIONS}/mock`);
  const start = page.getByRole('button', {
    name: 'Start interview: Live match updates for a sports app',
  });
  await start.click();
  await expect(running(page).getByRole('heading', { level: 2 })).toBeFocused();
  await page.getByRole('button', { name: 'Discard' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Discard' }).click();
  await expect(start).toBeFocused();
});

test('an interview past 45 minutes says time is up and counts the overtime', async ({ page }) => {
  await seed(
    page,
    withAttempt({ startedAt: new Date(Date.now() - 50 * MIN).toISOString() }),
    `${FOUNDATIONS}/mock`,
  );
  await expect(running(page)).toContainText('Time’s up');
  await expect(page.getByRole('timer', { name: 'Overtime' })).toHaveText(/^05:0\d$/);
  await expect(currentPhase(page)).toContainText('Wrap-up');
});

test('ending asks first, then shows the rubric; ticking scores; Copy for review copies notes and rubric', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const startedAt = new Date(Date.now() - 20 * MIN).toISOString();
  await seed(
    page,
    withAttempt({ startedAt, notes: { requirements: 'Fan-out to five million viewers' } }),
    `${FOUNDATIONS}/mock`,
  );
  await page.getByRole('button', { name: 'End interview' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'End interview' }).click();

  await expect(results(page)).toBeVisible();
  await expect(results(page)).toContainText('Fan-out to five million viewers');
  const score = results(page).locator('[data-rubric-score]');
  const before = await score.textContent();
  await results(page).getByRole('checkbox').first().check();
  await expect(score).not.toHaveText(before ?? '');

  await page.getByRole('button', { name: 'Copy for review' }).click();
  await expect(page.getByText(/^Copied\./)).toBeVisible();
  const clipboard = await page.evaluate(() => navigator.clipboard.readText());
  expect(clipboard).toContain('# Mock interview review:');
  expect(clipboard).toContain('Fan-out to five million viewers');
  expect(clipboard).toContain('- [x]');

  const mocks = await savedMocks(page);
  expect(mocks[0]?.endedAt).toBeDefined();
});

test('notes saved under a phase the interview no longer has show under Other notes and are copied', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await seed(
    page,
    withAttempt({
      startedAt: '2026-12-01T10:00:00.000Z',
      endedAt: '2026-12-01T10:41:00.000Z',
      notes: { requirements: 'Live scores', 'old-deep-dive': 'Fan-out through a pub/sub tier' },
    }),
    `${FOUNDATIONS}/mock`,
  );
  await page
    .locator('[data-mock-history]')
    .getByRole('button', { name: /Review/ })
    .click();
  await expect(results(page)).toBeVisible();
  const other = results(page).locator('[data-other-notes]');
  await expect(other).toContainText('Other notes');
  await expect(other).toContainText('old-deep-dive');
  await expect(other).toContainText('Fan-out through a pub/sub tier');

  await page.getByRole('button', { name: 'Copy for review' }).click();
  await expect(page.getByText(/^Copied\./)).toBeVisible();
  const clipboard = await page.evaluate(() => navigator.clipboard.readText());
  expect(clipboard).toContain('### Other notes');
  expect(clipboard).toContain('Fan-out through a pub/sub tier');
});

test('notes typed in another tab are not overwritten by this tab’s older copy', async ({
  page,
  context,
}) => {
  await seed(
    page,
    withAttempt({ startedAt: new Date(Date.now() - MIN).toISOString() }),
    `${FOUNDATIONS}/mock`,
  );
  const other = await context.newPage();
  await other.goto(`${FOUNDATIONS}/mock`);
  const here = page.getByRole('textbox', { name: 'Notes for Requirements' });
  const there = other.getByRole('textbox', { name: 'Notes for Requirements' });

  await here.fill('first draft from tab one');
  await page.waitForTimeout(600); // notes debounce
  await expect(there).toHaveValue('first draft from tab one');

  await there.fill('newer notes from tab two');
  await other.waitForTimeout(600);
  // Tab one typed earlier; the newest write wins, in its box and in storage.
  await expect(here).toHaveValue('newer notes from tab two');
  await page.evaluate(() => {
    document.dispatchEvent(new Event('visibilitychange'));
    window.dispatchEvent(new Event('pagehide'));
  });
  await page.waitForTimeout(100);
  expect((await savedMocks(page))[0]?.notes.requirements).toBe('newer notes from tab two');
  await other.close();
});

test('Discard asks first, then removes the interview', async ({ page }) => {
  await seed(
    page,
    withAttempt({ startedAt: new Date(Date.now() - MIN).toISOString() }),
    `${FOUNDATIONS}/mock`,
  );
  await page.getByRole('button', { name: 'Discard' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Discard' }).click();
  await expect(page.locator(`[data-mock="${HLD}"]`)).toBeVisible();
  expect(await savedMocks(page)).toEqual([]);
});

test('finished interviews are listed and reopen their results', async ({ page }) => {
  await seed(
    page,
    withAttempt({
      startedAt: '2026-12-01T10:00:00.000Z',
      endedAt: '2026-12-01T10:41:00.000Z',
      notes: { requirements: 'Earlier attempt notes' },
      selfScore: [],
    }),
    `${FOUNDATIONS}/mock`,
  );
  const past = page.locator('[data-mock-history]');
  await expect(past).toContainText('41:00');
  await past.getByRole('button', { name: /Review/ }).click();
  await expect(results(page)).toContainText('Earlier attempt notes');
  await page.getByRole('button', { name: 'Back to mock interviews' }).click();
  await expect(past).toBeVisible();
  await expect(past.getByRole('button', { name: /Review/ })).toBeFocused();
});

test('a running interview fits a 375 px screen', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await seed(
    page,
    withAttempt({ startedAt: new Date(Date.now() - MIN).toISOString() }),
    `${FOUNDATIONS}/mock`,
  );
  await expect(running(page)).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(overflow).toBeLessThanOrEqual(375);
});
