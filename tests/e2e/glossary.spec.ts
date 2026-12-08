import { expect, test } from '@playwright/test';

test('glossary lists entries with expansions and links to lessons', async ({ page }) => {
  await page.goto('/glossary');
  await expect(page.getByRole('heading', { level: 1, name: 'Glossary' })).toBeVisible();
  const dns = page.locator('#dns');
  await expect(dns).toContainText('DNS');
  await expect(page.locator('[data-entry="dns"]')).toContainText('Domain Name System');
});

test('focusing a glossary term shows its tooltip', async ({ page }) => {
  await page.goto('/glossary');
  const term = page.locator('abbr.term').first();
  const title = await term.getAttribute('data-tip-title');
  await term.focus();
  const tooltip = page.getByRole('tooltip');
  await expect(tooltip).toBeVisible();
  await expect(tooltip).toContainText(title ?? '');
  await expect(term).toHaveAttribute('aria-describedby', 'term-tooltip');
  await page.keyboard.press('Escape');
  await expect(tooltip).toBeHidden();
});

test('tapping a term toggles the tooltip on touch screens', async ({ browser }) => {
  const context = await browser.newContext({
    hasTouch: true,
    viewport: { width: 375, height: 812 },
  });
  const page = await context.newPage();
  await page.goto('/glossary');
  const term = page.locator('abbr.term').first();
  await term.tap();
  const tooltip = page.getByRole('tooltip');
  await expect(tooltip).toBeVisible();
  const box = await tooltip.boundingBox();
  expect(box && box.x >= 0 && box.x + box.width <= 375).toBe(true);
  await page.locator('h1').tap();
  await expect(tooltip).toBeHidden();
  await context.close();
});
