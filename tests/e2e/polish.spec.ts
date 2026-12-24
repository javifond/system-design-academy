import { expect, test, type Locator, type Page } from '@playwright/test';
import { lessonPath, seed, submittedState } from './helpers';
import { skipUntilWritten } from './written';

// Deferred findings from the build waves (widgets), fixed in the polish phase.

const unlocked = submittedState([], { settings: { skipLock: true, theme: 'light' } });

async function openWidget(page: Page, slug: string, selector: string): Promise<Locator> {
  skipUntilWritten(slug);
  await seed(page, unlocked, lessonPath(slug));
  const widget = page.locator(selector);
  await widget.scrollIntoViewIfNeeded();
  await expect(page.locator('astro-island', { has: widget })).not.toHaveAttribute('ssr', /.*/);
  return widget;
}

test('request lifecycle: focus stays on a live button when Previous or Next disables itself', async ({
  page,
}) => {
  const widget = await openWidget(page, 'request-path', 'figure.lc');
  const previous = widget.getByRole('button', { name: 'Previous step' });
  const next = widget.getByRole('button', { name: 'Next step' });
  await expect(previous).toBeDisabled();

  await next.focus();
  for (let i = 0; i < 12 && (await next.isEnabled()); i += 1) await page.keyboard.press('Enter');
  await expect(next).toBeDisabled();
  await expect(previous).toBeFocused();

  for (let i = 0; i < 12 && (await previous.isEnabled()); i += 1)
    await page.keyboard.press('Enter');
  await expect(previous).toBeDisabled();
  await expect(next).toBeFocused();
});

test('isolation simulator: focus stays on a live button when Step, Back or Reset disables itself', async ({
  page,
}) => {
  const widget = await openWidget(page, 'storage-and-transactions', 'figure.iso');
  const step = widget.getByRole('button', { name: 'Step', exact: true });
  const back = widget.getByRole('button', { name: 'Back' });
  const reset = widget.getByRole('button', { name: 'Reset' });

  await step.focus();
  await page.keyboard.press('Enter');
  await back.focus();
  await page.keyboard.press('Enter');
  await expect(back).toBeDisabled();
  await expect(step).toBeFocused();

  for (let i = 0; i < 12 && (await step.isEnabled()); i += 1) await page.keyboard.press('Enter');
  await expect(step).toBeDisabled();
  await expect(back).toBeFocused();

  await reset.focus();
  await page.keyboard.press('Enter');
  await expect(reset).toBeDisabled();
  await expect(step).toBeFocused();
});

test('isolation simulator: the anomaly hint describes its radio group', async ({ page }) => {
  const widget = await openWidget(page, 'storage-and-transactions', 'figure.iso');
  const group = widget.getByRole('group', { name: 'Anomaly' });
  const hint = group.locator('p').last();
  const text = (await hint.textContent()) ?? '';
  expect(text.length).toBeGreaterThan(10);
  await expect(group).toHaveAccessibleDescription(text);
  await group.getByRole('radio').last().check();
  const changed = (await hint.textContent()) ?? '';
  await expect(group).toHaveAccessibleDescription(changed);
});

test.describe('transport timeline at 375 px', () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test('lanes stretch to the width but marks keep their shape', async ({ page }) => {
    const widget = await openWidget(page, 'apis-and-realtime', 'figure.tt');
    const lane = widget.locator('.tt-lane svg').first();
    const laneBox = await lane.boundingBox();
    const circles = widget.locator('.tt-lane svg circle');
    expect(await circles.count()).toBeGreaterThan(0);
    for (const circle of (await circles.all()).slice(0, 5)) {
      const box = await circle.boundingBox();
      if (!box) throw new Error('circle not drawn');
      expect(Math.abs(box.width - box.height)).toBeLessThanOrEqual(1);
    }
    const tick = widget.locator('.tt-axis svg rect').first();
    const tickBox = await tick.boundingBox();
    expect(tickBox && tickBox.width).toBeGreaterThanOrEqual(3);
    const baseline = await lane.locator('line').first().boundingBox();
    expect(laneBox && baseline && baseline.width).toBeGreaterThan((laneBox?.width ?? 0) * 0.9);
  });
});
