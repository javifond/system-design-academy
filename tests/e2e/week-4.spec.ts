import { expect, test, type Locator, type Page } from '@playwright/test';
import { seed, submittedState } from './helpers';
import { WRITTEN_SLUGS } from './written';

const L14 = '/lessons/replication-sync-async';
const L16 = '/lessons/consistent-hashing';

// Lessons 14–18 sit behind Lesson 13; skip the lock rather than submit every earlier quiz.
// The real unlock from Lesson 13 to 14 is walked once, at the end of this file.
const unlocked = (theme: 'system' | 'light' | 'dark' = 'system') =>
  submittedState([], { settings: { skipLock: true, theme } });

async function hydrated(page: Page, widget: Locator): Promise<void> {
  await widget.scrollIntoViewIfNeeded();
  await expect(page.locator('astro-island', { has: widget })).not.toHaveAttribute('ssr', /.*/);
}

async function replicationWidget(page: Page, theme?: 'light' | 'dark'): Promise<Locator> {
  await seed(page, unlocked(theme), L14);
  const widget = page.locator('figure.rl');
  await hydrated(page, widget);
  return widget;
}

async function ringWidget(page: Page, theme?: 'light' | 'dark'): Promise<Locator> {
  await seed(page, unlocked(theme), L16);
  const widget = page.locator('figure.hr');
  await hydrated(page, widget);
  return widget;
}

const stat = (widget: Locator, name: string): Locator => widget.locator(`dd[data-stat="${name}"]`);

test('replication widget: stale read, read-your-writes and failover, all by keyboard', async ({
  page,
}) => {
  const widget = await replicationWidget(page);
  await expect(stat(widget, 'read')).toHaveText('the new value');

  await widget.getByRole('radio', { name: 'Healthy' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(widget.getByRole('radio', { name: 'Lagging follower' })).toBeChecked();
  await expect(stat(widget, 'served')).toHaveText('Follower 2');
  await expect(stat(widget, 'read')).toHaveText('the old value (stale)');

  await widget.getByRole('checkbox', { name: /Read-your-writes/ }).focus();
  await page.keyboard.press('Space');
  await expect(stat(widget, 'served')).toHaveText('Leader');
  await expect(stat(widget, 'read')).toHaveText('the new value');

  await widget.getByRole('slider', { name: 'Read at' }).focus();
  await page.keyboard.press('End');
  await expect(stat(widget, 'served')).toHaveText('Follower 2');
  await expect(stat(widget, 'read')).toHaveText('the new value');

  await widget.getByRole('radio', { name: 'Lagging follower' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(widget.getByRole('radio', { name: 'Failover' })).toBeChecked();
  await expect(stat(widget, 'ack')).toHaveText('at 50 ms');
  await expect(stat(widget, 'failover')).toHaveText(
    'Follower 1 promoted. An acknowledged write is lost.',
  );

  await widget.getByRole('radio', { name: /^Sync/ }).focus();
  await page.keyboard.press('Space');
  await expect(stat(widget, 'ack')).toContainText('never');
  await expect(stat(widget, 'failover')).toHaveText(
    'Follower 1 promoted. No acknowledged write is lost.',
  );
  await expect(widget).not.toContainText(/NaN|Infinity/);
});

test('hash ring: adding, removing and re-adding nodes and switching virtual nodes, by keyboard', async ({
  page,
}) => {
  const widget = await ringWidget(page);
  await expect(stat(widget, 'moved-ring')).toHaveText('–');

  await widget.getByRole('button', { name: 'Add a node' }).focus();
  await page.keyboard.press('Enter');
  await expect(stat(widget, 'change')).toHaveText('added node-E');
  const addedRing = (await stat(widget, 'moved-ring').textContent()) ?? '';
  const addedMod = (await stat(widget, 'moved-mod').textContent()) ?? '';
  const count = (text: string): number =>
    Number(/^([\d,]+) of 1,000/.exec(text)?.[1]?.replace(',', '') ?? Number.NaN);
  expect(count(addedRing)).toBeGreaterThan(0);
  expect(count(addedRing)).toBeLessThan(count(addedMod));
  expect(count(addedMod)).toBeGreaterThan(500);

  await widget.getByRole('button', { name: 'Remove node-E' }).focus();
  await page.keyboard.press('Enter');
  await expect(stat(widget, 'change')).toHaveText('removed node-E');
  // Removing the node moves back exactly the keys it took.
  await expect(stat(widget, 'moved-ring')).toHaveText(addedRing);

  await widget.getByRole('radio', { name: /^16 virtual nodes/ }).focus();
  await page.keyboard.press('ArrowUp');
  await expect(widget.getByRole('radio', { name: '1 point' })).toBeChecked();
  await expect(stat(widget, 'change')).toHaveText('virtual nodes 16 → 1');
  await expect(stat(widget, 'moved-mod')).toHaveText('0 of 1,000 (0%)');
  await expect(stat(widget, 'busiest')).toContainText('× the mean of 250');
  await expect(widget).not.toContainText(/NaN|Infinity/);
});

test.describe('at 375 px with reduced motion', () => {
  test.use({ viewport: { width: 375, height: 812 }, reducedMotion: 'reduce' });

  const noPageScroll = async (page: Page): Promise<void> => {
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      375,
    );
  };

  for (const theme of ['light', 'dark'] as const) {
    test(`replication widget mid-interaction fits, ${theme}`, async ({ page }) => {
      const widget = await replicationWidget(page, theme);
      await widget.getByRole('radio', { name: 'Failover' }).check();
      await widget.getByRole('checkbox', { name: /Read-your-writes/ }).check();
      await widget.getByRole('slider', { name: 'Follower 2 lag' }).focus();
      await page.keyboard.press('End');
      await expect(stat(widget, 'failover')).toContainText('promoted');
      await noPageScroll(page);
      const box = await widget.boundingBox();
      expect(box && box.x >= 0 && box.x + box.width <= 375).toBe(true);
    });

    test(`hash ring mid-interaction fits and does not animate key moves, ${theme}`, async ({
      page,
    }) => {
      const widget = await ringWidget(page, theme);
      await widget.getByRole('button', { name: 'Add a node' }).click();
      await widget.getByRole('button', { name: 'Remove node-B' }).click();
      await expect(stat(widget, 'change')).toHaveText('removed node-B');
      await noPageScroll(page);
      const box = await widget.boundingBox();
      expect(box && box.x >= 0 && box.x + box.width <= 375).toBe(true);
      const durations = await widget
        .locator('circle.hr-key')
        .first()
        .evaluate((el) => getComputedStyle(el).transitionDuration);
      expect(Math.max(...durations.split(',').map((d) => Number.parseFloat(d)))).toBeLessThan(
        0.001,
      );
    });
  }
});

test('the cheatsheet lists the five Week 4 lessons', async ({ page }) => {
  await page.goto('/cheatsheet');
  const main = page.locator('main');
  for (const title of [
    'Replication, sync vs async',
    'Sharding and partitioning',
    'Consistent hashing',
    'Consistency patterns',
    'CAP and PACELC',
  ]) {
    await expect(main.getByRole('link', { name: title, exact: true })).toBeVisible();
  }
});

test('the mock interview page lists the key-value store prompt', async ({ page }) => {
  await page.goto('/mock');
  await expect(page.locator('[data-mock="key-value-store"]')).toContainText(
    'A distributed key-value store',
  );
});

test('replication widget: a read before the write completes is not called stale, and results are announced', async ({
  page,
}) => {
  const widget = await replicationWidget(page);
  await widget.getByRole('radio', { name: 'Healthy' }).focus();
  await page.keyboard.press('ArrowLeft');
  await expect(widget.getByRole('radio', { name: 'Failover' })).toBeChecked();
  await expect(widget.locator('p[role="status"]')).toContainText('The read saw');
  await expect(widget.locator('p[role="status"]')).toContainText('Follower 1 promoted');

  await widget.getByRole('radio', { name: /^Sync/ }).focus();
  await page.keyboard.press('Space');
  await expect(stat(widget, 'read')).toContainText('the old value');
  await expect(stat(widget, 'read')).not.toContainText('(stale)');
  await expect(stat(widget, 'read')).toContainText('never completed');
});

test('hash ring: keyboard focus survives Remove and the last Add, and each change is announced', async ({
  page,
}) => {
  const widget = await ringWidget(page);
  await widget.getByRole('button', { name: 'Remove node-B' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.locator(':focus')).toHaveAttribute('aria-label', 'Remove node-C');
  await expect(widget.locator('p[role="status"]')).toContainText('removed node-B');
  await expect(widget.locator('p[role="status"]')).toContainText('on the ring');

  const add = widget.getByRole('button', { name: 'Add a node' });
  await add.focus();
  for (let nodes = 3; nodes < 10; nodes += 1) await page.keyboard.press('Enter');
  await expect(add).toBeDisabled();
  await expect(page.locator(':focus')).toHaveAttribute('aria-label', /^Remove node-/);
});

test('submitting Lesson 13’s quiz unlocks Lesson 14, without skip lock', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const L13 = 'choosing-a-database';
  const before = WRITTEN_SLUGS.slice(0, WRITTEN_SLUGS.indexOf(L13));
  expect(before).toHaveLength(12);
  await seed(page, submittedState(before), L14);
  await expect(page.locator('[data-lock-overlay]')).toBeVisible();
  await expect(page.locator('[data-lock-overlay]')).toContainText('Lesson 13');

  await page.goto(`/lessons/${L13}`);
  await expect(page.locator('[data-lock-overlay]')).toBeHidden();
  await page.locator('#quiz').scrollIntoViewIfNeeded();
  await expect(page.locator('#quiz astro-island')).not.toHaveAttribute('ssr', /.*/);
  await page.locator('#quiz').getByRole('radio').first().check();
  await page.getByRole('textbox', { name: 'Your answer' }).nth(0).fill('Find the hot query first.');
  await page.getByRole('textbox', { name: 'Your answer' }).nth(1).fill('Pick by access pattern.');
  await page.getByRole('button', { name: 'Submit answers' }).click();
  await expect(page.locator('[data-unlock-banner]')).toContainText('Lesson 14 unlocked');

  await page.goto(L14);
  await expect(page.locator('main h1').first()).toBeVisible();
  await expect(page.locator('[data-lock-overlay]')).toBeHidden();
});
