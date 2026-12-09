import { expect, test } from '@playwright/test';

test('Ctrl+K opens search, finds DNS, Enter opens the result', async ({ page }) => {
  await page.goto('/');
  await page.waitForFunction(() => document.querySelector('[data-search-ready]') !== null);
  await page.keyboard.press('Control+K');
  const dialog = page.getByRole('dialog', { name: 'Search' });
  await expect(dialog).toBeVisible();
  await dialog.getByRole('combobox', { name: 'Search lessons and glossary' }).fill('DNS');
  const results = dialog.getByRole('option');
  await expect(results.first()).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/(glossary|lessons\/)/);
});

test('each result is itself a link: middle-click opens a tab, click opens it, nothing nested', async ({
  page,
  context,
}) => {
  await page.goto('/');
  await page.waitForFunction(() => document.querySelector('[data-search-ready]') !== null);
  await page.keyboard.press('Control+K');
  const dialog = page.getByRole('dialog', { name: 'Search' });
  await dialog.getByRole('combobox', { name: 'Search lessons and glossary' }).fill('DNS');
  const first = dialog.getByRole('option').first();
  await expect(first).toBeVisible();
  // The option is the link (so Shift-click and Copy link work natively), with no link inside it.
  await expect(first).toHaveAttribute('href', /\/(glossary|lessons\/)/);
  await expect(
    dialog.getByRole('listbox').locator('[role="option"] :is(a, button, [href])'),
  ).toHaveCount(0);
  const target = new URL((await first.getAttribute('href')) ?? '', page.url()).href;

  const opened = context.waitForEvent('page', { timeout: 5_000 });
  await first.click({ button: 'middle' });
  const tab = await opened;
  await tab.waitForLoadState();
  expect(tab.url()).toBe(target);
  await tab.close();
  await expect(page).toHaveURL(/\/$/); // middle-click leaves this page alone

  await first.click();
  await expect(page).toHaveURL(/\/(glossary|lessons\/)/);
});

test('the header search button opens the dialog and Escape returns focus', async ({ page }) => {
  await page.goto('/');
  await page.waitForFunction(() => document.querySelector('[data-search-ready]') !== null);
  const trigger = page.getByRole('button', { name: /^Search/ });
  await trigger.click();
  const dialog = page.getByRole('dialog', { name: 'Search' });
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
});

test('a missing search index shows how to build it', async ({ page }) => {
  await page.route('**/pagefind/pagefind.js', (route) => route.abort());
  await page.goto('/');
  await page.waitForFunction(() => document.querySelector('[data-search-ready]') !== null);
  await page.keyboard.press('Control+K');
  await expect(page.getByRole('dialog', { name: 'Search' })).toContainText(
    'Search index not built yet. Run pnpm build.',
  );
});

test.describe('on a touch-size screen', () => {
  test.use({ viewport: { width: 375, height: 812 }, hasTouch: true });

  test('search can be closed without a keyboard', async ({ page }) => {
    await page.goto('/');
    await page.waitForFunction(() => document.querySelector('[data-search-ready]') !== null);
    const dialog = page.getByRole('dialog', { name: 'Search' });

    await page.getByRole('button', { name: /^Search/ }).tap();
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', { name: 'Close search' }).tap();
    await expect(dialog).toBeHidden();

    await page.getByRole('button', { name: /^Search/ }).tap();
    await expect(dialog).toBeVisible();
    await page.mouse.click(10, 790); // the backdrop, outside the panel
    await expect(dialog).toBeHidden();
  });
});
