import { expect, test } from '@playwright/test';
import { FOUNDATIONS } from './helpers';

test('“Start today” on a plan page left open past midnight uses the new day', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-08T23:55:00') });
  await page.goto(`${FOUNDATIONS}/plan`);
  await expect(page.locator('[data-plan][data-ready="true"]')).toContainText('Pick a start date');
  await page.clock.fastForward('10:00');
  await page.getByRole('button', { name: 'Start today' }).click();
  await expect(page.getByLabel('Start date')).toHaveValue('2026-12-09');
});
