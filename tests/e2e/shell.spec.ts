import { expect, test } from '@playwright/test';

test.use({ colorScheme: 'light' });

test('desktop sidebar lists 26 lessons under 6 weeks', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/');
  const sidebar = page.getByRole('complementary', { name: 'Curriculum' });
  await expect(sidebar).toBeVisible();
  await expect(sidebar.locator('[data-lesson-slug]')).toHaveCount(26);
  await expect(sidebar.getByRole('heading', { level: 2 })).toHaveCount(6);
});

test('theme toggle cycles and persists across reload', async ({ page }) => {
  await page.goto('/');
  const html = page.locator('html');
  await expect(html).toHaveAttribute('data-theme', 'light');
  const toggle = page.getByRole('button', { name: /^Theme:/ });
  await toggle.click();
  await expect(html).toHaveAttribute('data-theme-pref', 'light');
  await toggle.click();
  await expect(html).toHaveAttribute('data-theme', 'dark');
  await page.reload();
  await expect(html).toHaveAttribute('data-theme', 'dark');
  await expect(page.getByRole('button', { name: /^Theme: dark/ })).toBeVisible();
});

test('mobile menu opens the curriculum in a dialog and Escape closes it', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(page.getByRole('complementary', { name: 'Curriculum' })).toBeHidden();
  await page.getByRole('button', { name: 'Menu' }).click();
  const dialog = page.getByRole('dialog', { name: 'Navigation' });
  await expect(dialog).toBeVisible();
  await expect(dialog.locator('[data-lesson-slug]')).toHaveCount(26);
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
});
