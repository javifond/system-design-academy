import { expect, test, type Page } from '@playwright/test';
import { seed, submittedState } from './helpers';
import { WRITTEN_SLUGS } from './written';

const L11 = '/lessons/acid-isolation-levels';
// Everything before Lesson 11 submitted, so it is unlocked.
const beforeL11 = WRITTEN_SLUGS.slice(0, WRITTEN_SLUGS.indexOf('acid-isolation-levels'));

async function openSimulator(page: Page, theme: 'light' | 'dark' = 'light') {
  await seed(page, submittedState(beforeL11, { settings: { skipLock: false, theme } }), L11);
  const widget = page.locator('figure.iso');
  await widget.scrollIntoViewIfNeeded();
  await expect(page.locator('astro-island', { has: widget })).not.toHaveAttribute('ssr', /.*/);
  return widget;
}

const WEEK_3_TITLES = [
  'Relational model and indexes',
  'ACID and isolation levels',
  'Document, wide-column, key-value stores',
  'Choosing a database (B-tree vs LSM-tree)',
];

test('the cheatsheet lists the four Week 3 lessons and their numbers', async ({ page }) => {
  await page.goto('/cheatsheet');
  for (const title of WEEK_3_TITLES) {
    await expect(
      page.locator('main').getByRole('link', { name: title, exact: true }),
    ).toBeVisible();
  }
  const numbers = page.getByRole('table', { name: 'Numbers to remember' });
  await expect(numbers).toContainText('16 KB');
  await expect(numbers).toContainText('400 KB');
  await expect(numbers).toContainText('16 mebibytes');
});

test('the mock interview page lists the Week 3 seat reservations prompt', async ({ page }) => {
  await page.goto('/mock');
  const mock = page.locator('[data-mock="seat-booking"]');
  await expect(mock).toContainText('Seat reservations for a concert on-sale');
  await expect(mock).toContainText(/week 3/i);
});

test.describe('isolation simulator', () => {
  test('runs start to finish from the keyboard, announcing each step once', async ({ page }) => {
    const widget = await openSimulator(page);
    const live = widget.locator('[data-iso-live]');
    const step = widget.getByRole('button', { name: 'Step', exact: true });
    const back = widget.getByRole('button', { name: 'Back', exact: true });
    await expect(widget.locator('[aria-live]')).toHaveCount(1);

    // Choose the lock-based engine and repeatable read with arrow keys, as a keyboard user would.
    await widget.getByRole('radio', { name: /Snapshot-based/ }).focus();
    await page.keyboard.press('ArrowUp');
    await expect(widget.getByRole('radio', { name: /Lock-based/ })).toBeChecked();
    await widget.getByRole('radio', { name: 'Read committed', exact: true }).focus();
    await page.keyboard.press('ArrowRight');
    await expect(widget.getByRole('radio', { name: 'Repeatable read', exact: true })).toBeChecked();
    await expect(live).toHaveText(/Ready/);
    await expect(back).toBeDisabled();

    // Lost update is selected by default: 6 steps ending in a deadlock.
    await step.focus();
    const seen: string[] = [];
    for (let i = 1; i <= 6; i += 1) {
      await page.keyboard.press('Enter');
      await expect(live).toHaveText(new RegExp(`^Step ${String(i)} of 6\\.`));
      seen.push((await live.textContent()) ?? '');
    }
    expect(new Set(seen).size).toBe(6);
    expect(seen[3]).toMatch(/Deadlock/);
    await expect(step).toBeDisabled();
    await expect(widget.locator('[data-outcome="aborted"]')).toBeVisible();
    await expect(widget.locator('[data-outcome]')).toContainText('Derived from the locking rules');

    // Back works from the keyboard and hides the outcome again.
    await back.focus();
    await page.keyboard.press('Enter');
    await expect(live).toHaveText(/^Step 5 of 6\./);
    await expect(widget.locator('[data-outcome]')).toHaveCount(0);
  });

  test('changing engine, level or anomaly mid-run starts again at step 0', async ({ page }) => {
    const widget = await openSimulator(page);
    const live = widget.locator('[data-iso-live]');
    const step = widget.getByRole('button', { name: 'Step', exact: true });
    for (const change of [
      () => widget.getByRole('radio', { name: /Lock-based/ }).check(),
      () => widget.getByRole('radio', { name: 'Serializable', exact: true }).check(),
      () => widget.getByRole('radio', { name: 'Write skew', exact: true }).check(),
    ]) {
      await step.click();
      await step.click();
      await expect(live).toHaveText(/^Step 2 of/);
      await change();
      await expect(live).toHaveText(/Ready/);
      await expect(widget.getByRole('button', { name: 'Back', exact: true })).toBeDisabled();
      await expect(widget.locator('.iso-step')).toHaveCount(0);
    }
  });

  test('shows the anomaly when PostgreSQL-style read committed loses an update', async ({
    page,
  }) => {
    const widget = await openSimulator(page);
    const step = widget.getByRole('button', { name: 'Step', exact: true });
    for (let i = 0; i < 7; i += 1) await step.click();
    await expect(widget.locator('.iso-step-anomaly')).toContainText('likes is 11');
    await expect(widget.locator('[data-outcome="anomaly"]')).toContainText(
      'Derived from the documented rules',
    );
  });

  for (const theme of ['light', 'dark'] as const) {
    test.describe(`at 375 px, ${theme}, reduced motion`, () => {
      test.use({ viewport: { width: 375, height: 812 }, reducedMotion: 'reduce' });

      test('mid-run fits without page scroll and animates nothing', async ({ page }) => {
        const widget = await openSimulator(page, theme);
        await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
        await widget.getByRole('radio', { name: 'Write skew', exact: true }).check();
        const step = widget.getByRole('button', { name: 'Step', exact: true });
        for (let i = 0; i < 3; i += 1) await step.click();
        await expect(widget.locator('.iso-step')).toHaveCount(3);
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
          375,
        );
        const animation = await widget
          .locator('.iso-step')
          .last()
          .evaluate((el) => getComputedStyle(el).animationName);
        expect(animation).toBe('none');
      });
    });
  }

  test('animates a new step when motion is allowed', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    const widget = await openSimulator(page);
    await widget.getByRole('button', { name: 'Step', exact: true }).click();
    const animation = await widget
      .locator('.iso-step')
      .last()
      .evaluate((el) => getComputedStyle(el).animationName);
    expect(animation).toBe('iso-step-in');
  });
});
