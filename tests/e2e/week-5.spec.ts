import { expect, test, type Locator, type Page } from '@playwright/test';
import { seed, submittedState } from './helpers';

const L20 = '/lessons/caching-strategies-eviction';
const L22 = '/lessons/resiliency-circuit-breakers';

// Lessons 19–22 sit behind Lesson 18; skip the lock rather than submit every earlier quiz.
const unlocked = (theme: 'system' | 'light' | 'dark' = 'system') =>
  submittedState([], { settings: { skipLock: true, theme } });

async function hydrated(page: Page, widget: Locator): Promise<void> {
  await widget.scrollIntoViewIfNeeded();
  await expect(page.locator('astro-island', { has: widget })).not.toHaveAttribute('ssr', /.*/);
}

async function evictionWidget(page: Page, theme?: 'light' | 'dark'): Promise<Locator> {
  await seed(page, unlocked(theme), L20);
  const widget = page.locator('figure.ce');
  await hydrated(page, widget);
  return widget;
}

async function breakerWidget(page: Page, theme?: 'light' | 'dark'): Promise<Locator> {
  await seed(page, unlocked(theme), L22);
  const widget = page.locator('figure.cb');
  await hydrated(page, widget);
  return widget;
}

const status = (widget: Locator): Locator => widget.locator('p[role="status"]');
const rate = (widget: Locator, policy: string): Locator =>
  widget.locator(`dd[data-rate="${policy}"]`);
const stat = (widget: Locator, name: string): Locator => widget.locator(`dd[data-stat="${name}"]`);

test('eviction playground: presets, cache size and stepping, all by keyboard, with each change announced', async ({
  page,
}) => {
  const widget = await evictionWidget(page);
  await expect(rate(widget, 'lfu')).toHaveText('60% hits (21 of 35)');
  await expect(rate(widget, 'lru')).toHaveText('43% hits (15 of 35)');
  await expect(status(widget)).toHaveText(
    'A scan, cache size 4. Hit rates over all 35 requests: LRU 43%, LFU 60%, FIFO 43%.',
  );

  await widget.getByRole('button', { name: 'Step' }).focus();
  await page.keyboard.press('Enter');
  await expect(status(widget)).toHaveText(
    'Request 1 of 35, key A. LRU: miss. LFU: miss. FIFO: miss.',
  );
  await page.keyboard.press('Enter');
  await expect(status(widget)).toContainText('Request 2 of 35, key B.');

  await widget.getByRole('radio', { name: 'A scan' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(widget.getByRole('radio', { name: 'Popularity shifts' })).toBeChecked();
  await expect(status(widget)).toContainText('Popularity shifts, cache size 3.');
  await expect(rate(widget, 'lru')).toHaveText('85% hits (29 of 34)');
  await expect(rate(widget, 'lfu')).toHaveText('24% hits (8 of 34)');

  await widget.getByRole('slider', { name: 'Cache size' }).focus();
  await page.keyboard.press('End');
  await expect(status(widget)).toContainText('cache size 8.');
  // Five distinct keys fit in eight slots: every policy misses only on first sight.
  for (const policy of ['lru', 'lfu', 'fifo'])
    await expect(rate(widget, policy)).toHaveText('85% hits (29 of 34)');
  await expect(widget).not.toContainText(/NaN|Infinity|undefined/);
});

test('eviction playground: keyboard focus survives Step, Back and Reset disabling themselves', async ({
  page,
}) => {
  const widget = await evictionWidget(page);
  const step = widget.getByRole('button', { name: 'Step' });
  const back = widget.getByRole('button', { name: 'Back' });
  const reset = widget.getByRole('button', { name: 'Reset' });
  await expect(back).toBeDisabled();
  await expect(reset).toBeDisabled();

  await step.focus();
  await page.keyboard.press('Enter');
  await back.focus();
  await page.keyboard.press('Enter');
  await expect(back).toBeDisabled();
  await expect(step).toBeFocused();

  for (let i = 0; i < 35; i += 1) await page.keyboard.press('Enter');
  await expect(step).toBeDisabled();
  await expect(back).toBeFocused();
  await expect(status(widget)).toContainText('Request 35 of 35, key C.');

  await reset.focus();
  await page.keyboard.press('Enter');
  await expect(reset).toBeDisabled();
  await expect(step).toBeFocused();
  await expect(status(widget)).toContainText('Hit rates over all 35 requests');
});

test('circuit breaker: presets and settings by keyboard, with each result announced', async ({
  page,
}) => {
  const widget = await breakerWidget(page);
  await expect(stat(widget, 'downstream')).toHaveText('70 of 120 (all 120 without a breaker)');
  await expect(stat(widget, 'rejected')).toHaveText('50');
  await expect(status(widget)).toContainText('Long outage: 70 of 120 calls reached the dependency');

  await widget.getByRole('radio', { name: 'Long outage' }).focus();
  await page.keyboard.press('ArrowLeft');
  await expect(widget.getByRole('radio', { name: 'Short blip' })).toBeChecked();
  await expect(stat(widget, 'transitions')).toHaveText('none: it stayed closed');
  await expect(status(widget)).toContainText('Short blip: 120 of 120 calls reached');

  // At a 10% threshold, one failure in the window of ten is enough to open it.
  await widget.getByRole('slider', { name: 'Failure rate that opens it' }).focus();
  await page.keyboard.press('Home');
  await expect(widget.locator('output[data-control="failureRateThreshold"]')).toHaveText('10%');
  await expect(stat(widget, 'transitions')).toContainText('closed → open');
  await expect(status(widget)).not.toContainText('120 of 120 calls reached');

  await widget.getByRole('slider', { name: 'Minimum calls before judging' }).focus();
  await page.keyboard.press('End');
  await expect(widget.locator('output[data-control="minimumNumberOfCalls"]')).toHaveText(
    '20 (counts as 10)',
  );
  await expect(widget).not.toContainText(/NaN|Infinity|undefined/);
});

test('the circuit breaker states its numbers are illustrative and quotes the documented defaults', async ({
  page,
}) => {
  const widget = await breakerWidget(page);
  await expect(widget).toContainText('These settings are illustrative');
  await expect(widget).toContainText('failureRateThreshold 50%, slidingWindowSize 100 calls');
});

test.describe('at 375 px with reduced motion', () => {
  test.use({ viewport: { width: 375, height: 812 }, reducedMotion: 'reduce' });

  const fits = async (page: Page, widget: Locator): Promise<void> => {
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      375,
    );
    const box = await widget.boundingBox();
    expect(box && box.x >= 0 && box.x + box.width <= 375).toBe(true);
  };

  for (const theme of ['light', 'dark'] as const) {
    test(`eviction playground mid-interaction fits, ${theme}`, async ({ page }) => {
      const widget = await evictionWidget(page, theme);
      await widget.getByRole('slider', { name: 'Cache size' }).focus();
      await page.keyboard.press('End');
      const step = widget.getByRole('button', { name: 'Step' });
      for (let i = 0; i < 12; i += 1) await step.click();
      await expect(status(widget)).toContainText('Request 12 of 35');
      await fits(page, widget);
    });

    test(`circuit breaker mid-interaction fits, ${theme}`, async ({ page }) => {
      const widget = await breakerWidget(page, theme);
      await widget.getByRole('radio', { name: 'Flapping dependency' }).check();
      await widget.getByRole('slider', { name: 'Trial calls in half-open' }).focus();
      await page.keyboard.press('End');
      await expect(stat(widget, 'transitions')).toContainText('half-open');
      await fits(page, widget);
    });
  }
});

test('the cheatsheet lists the four Week 5 lessons', async ({ page }) => {
  await page.goto('/cheatsheet');
  const main = page.locator('main');
  for (const title of [
    'Vertical vs horizontal scaling, L4 vs L7 load balancers',
    'Caching strategies and eviction',
    'Availability patterns',
    'Resiliency and circuit breakers',
  ]) {
    await expect(main.getByRole('link', { name: title, exact: true })).toBeVisible();
  }
});

test('the mock interview page lists the URL shortener and LRU cache prompts', async ({ page }) => {
  await page.goto('/mock');
  await expect(page.locator('[data-mock="url-shortener"]')).toContainText(
    'A URL shortener at scale',
  );
  await expect(page.locator('[data-mock="lru-cache"]')).toContainText('An LRU cache in TypeScript');
});
