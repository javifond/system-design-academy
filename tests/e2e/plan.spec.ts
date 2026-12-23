import { expect, test, type Page } from '@playwright/test';
import { L1, seed, submittedState } from './helpers';

const plan = (page: Page) => page.locator('[data-plan][data-ready="true"]');
const week = (page: Page, n: number) => page.locator(`[data-plan-week="${String(n)}"]`);

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-10T12:00:00'));
});

test('without a start date the plan asks for one; picking a date dates every week and survives a reload', async ({
  page,
}) => {
  await page.goto('/plan');
  await expect(plan(page)).toContainText('Pick a start date');
  await page.getByLabel('Start date').fill('2026-12-07');
  await expect(week(page, 1)).toContainText('Mon 7 Dec – Sun 13 Dec');
  await expect(week(page, 3)).toContainText('Mon 21 Dec – Sun 27 Dec');
  await expect(week(page, 1)).toHaveAttribute('data-current', 'true');
  await page.reload();
  await expect(week(page, 1)).toContainText('Mon 7 Dec – Sun 13 Dec');
});

test('a submitted lesson ticks itself; earlier undone lessons count as overdue', async ({
  page,
}) => {
  await seed(
    page,
    submittedState([L1], { plan: { startDate: '2026-12-07', manualChecked: [] } }),
    '/plan',
  );
  await expect(page.locator(`[data-plan-item="${L1}"]`)).toHaveAttribute('data-done', 'true');
  await expect(page.locator('[data-plan-item="capacity-and-scaling"]')).toHaveAttribute(
    'data-overdue',
    'true',
  );
  await expect(page.locator('[data-plan-summary]')).toContainText('1 overdue');
});

test('a practice task can be ticked and stays ticked after a reload', async ({ page }) => {
  await seed(
    page,
    submittedState([], { plan: { startDate: '2026-12-07', manualChecked: [] } }),
    '/plan',
  );
  const task = page.getByRole('checkbox', { name: /Back-of-envelope drill/ });
  await task.check();
  await page.reload();
  await expect(page.getByRole('checkbox', { name: /Back-of-envelope drill/ })).toBeChecked();
});

test('a start date in the future counts down', async ({ page }) => {
  await seed(
    page,
    submittedState([], { plan: { startDate: '2026-12-14', manualChecked: [] } }),
    '/plan',
  );
  await expect(page.locator('[data-plan-summary]')).toContainText('Starts in 4 days');
});

test('glossary terms in plan rows are plain text, so tapping one never ticks a task', async ({
  page,
}) => {
  await seed(
    page,
    submittedState([], { plan: { startDate: '2026-12-07', manualChecked: [] } }),
    '/plan',
  );
  await expect(plan(page)).toBeVisible();
  await expect(page.locator('[data-plan-item] abbr')).toHaveCount(0);
});
