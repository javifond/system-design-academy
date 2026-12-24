import { expect, test, type Page } from '@playwright/test';
import { FOUNDATIONS, seed, submittedState } from './helpers';

const DARK = submittedState([], { settings: { skipLock: false, theme: 'dark' } });

/**
 * Measured: 16 A4 pages (about 11 of lesson points, kept whole, and 5 of the numbers table). The
 * screen layout printed takes 21. The cap leaves two pages for new content and catches the layout
 * falling back to screen spacing or the sidebar column.
 */
const MAX_PAGES = 18;

/** A4 is 210 mm wide; less the 14 mm side margins in print.css, about 688 CSS px of content. */
const PRINTABLE_WIDTH = 688;

async function openDarkCheatsheetForPrint(page: Page): Promise<void> {
  await seed(page, DARK, `${FOUNDATIONS}/cheatsheet`);
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.emulateMedia({ media: 'print' });
}

test.describe('printing the cheatsheet', () => {
  test.use({ viewport: { width: PRINTABLE_WIDTH, height: 1000 } });

  test('in dark mode, print shows only the cheat sheet, in black on white', async ({ page }) => {
    await openDarkCheatsheetForPrint(page);

    for (const chrome of [
      'header.sticky',
      'aside[aria-label="Curriculum"]',
      '[data-nav-open]',
      '[data-search-trigger]',
      '[data-theme-toggle], .theme-toggle',
      '[data-print]',
      '.skip-link',
      '[data-update-prompt]',
    ]) {
      for (const element of await page.locator(chrome).all()) await expect(element).toBeHidden();
    }
    await expect(page.locator('main h1')).toHaveText('Cheatsheet');

    const colours = await page.evaluate(() => ({
      html: getComputedStyle(document.documentElement).backgroundColor,
      body: getComputedStyle(document.body).backgroundColor,
      text: getComputedStyle(document.body).color,
      table: getComputedStyle(document.querySelector('main table') ?? document.body)
        .backgroundColor,
    }));
    expect(colours.html).toBe('rgb(255, 255, 255)');
    expect(colours.body).toBe('rgb(255, 255, 255)');
    expect(colours.text).toBe('rgb(0, 0, 0)');
    expect(colours.table).not.toMatch(/^rgb\((\d{1,2}|1[0-9]{2}), /); // no dark panel
    // The week colours fall back to the light palette, which reads on paper.
    await expect(page.locator('.cs-lesson-meta').first()).toHaveCSS('color', 'rgb(35, 70, 200)');
  });

  test('links read without colour; table rows stay whole and header rows repeat', async ({
    page,
  }) => {
    await openDarkCheatsheetForPrint(page);
    for (const link of [
      page.locator('.cs-lesson-title a').first(),
      page.locator('main table a').first(),
    ]) {
      await expect(link).toHaveCSS('color', 'rgb(0, 0, 0)');
      await expect(link).toHaveCSS('text-decoration-line', 'underline');
    }
    const table = page.getByRole('table', { name: 'Numbers to remember' });
    await expect(table.locator('tbody tr').first()).toHaveCSS('break-inside', 'avoid');
    await expect(table.locator('thead')).toHaveCSS('display', 'table-header-group');
  });

  test('the numbers table and long lines fit the printable width', async ({ page }) => {
    await openDarkCheatsheetForPrint(page);
    const overflow = await page.evaluate(() => {
      const main = document.querySelector('main');
      const table = document.querySelector('main table');
      if (!main || !table) return { page: -1, table: -1 };
      return {
        page: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        table: table.getBoundingClientRect().right - main.getBoundingClientRect().right,
      };
    });
    expect(overflow.page).toBeLessThanOrEqual(0);
    expect(overflow.table).toBeLessThanOrEqual(0);
  });

  test('the printer’s paper size wins: the stylesheet sets margins, not a page size', async ({
    page,
  }) => {
    await seed(page, DARK, `${FOUNDATIONS}/cheatsheet`);
    // Honour any CSS @page size, as a print dialog does: a forced A4 would beat US Letter here.
    const pdf = await page.pdf({ format: 'Letter', preferCSSPageSize: true });
    const boxes = pdf.toString('latin1').match(/\/MediaBox\s*\[[^\]]*\]/g) ?? [];
    expect(boxes.length).toBeGreaterThan(0);
    for (const box of new Set(boxes)) expect(box).toMatch(/\[\s*0\s+0\s+612\s+792\s*\]/); // 8.5 × 11 in
  });

  test(`an A4 PDF takes at most ${String(MAX_PAGES)} pages`, async ({ page }) => {
    await seed(page, DARK, `${FOUNDATIONS}/cheatsheet`);
    const pdf = await page.pdf({ format: 'A4' });
    const pages = pdf.toString('latin1').match(/\/Type\s*\/Page(?!s)/g)?.length ?? 0;
    expect(pages).toBeGreaterThan(0);
    expect(pages).toBeLessThanOrEqual(MAX_PAGES);
  });
});
