import { expect, test, type Locator, type Page } from '@playwright/test';
import { seed, submittedState } from './helpers';

const L25 = '/lessons/structural-design-patterns';

// Lessons 23–26 sit behind Lesson 22; skip the lock rather than submit every earlier quiz
// (week-4.spec.ts walks one real unlock).
const unlocked = (
  theme: 'system' | 'light' | 'dark' = 'system',
  extra: Record<string, unknown> = {},
) => submittedState([], { settings: { skipLock: true, theme }, ...extra });

/** Scrolls to an island's container and waits until the island has hydrated. */
async function hydrated(container: Locator): Promise<Locator> {
  await container.scrollIntoViewIfNeeded();
  await expect(container.locator('astro-island').first()).not.toHaveAttribute('ssr', /.*/);
  return container;
}

const openExercise = (page: Page, id: string): Promise<Locator> =>
  hydrated(page.locator(`[data-lld="${id}"]`));

const noPageScroll = async (page: Page): Promise<void> => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
};

const L24 = '/lessons/event-driven-queues';

async function queueWidget(page: Page, theme?: 'light' | 'dark'): Promise<Locator> {
  await seed(page, unlocked(theme), L24);
  const widget = page.locator('figure.qb');
  await widget.scrollIntoViewIfNeeded();
  await expect(page.locator('astro-island', { has: widget })).not.toHaveAttribute('ssr', /.*/);
  return widget;
}

const stat = (widget: Locator, name: string): Locator => widget.locator(`dd[data-stat="${name}"]`);

test('queue widget: presets and sliders by keyboard, with every result announced', async ({
  page,
}) => {
  const widget = await queueWidget(page);
  const status = widget.locator('p[role="status"]');
  await expect(stat(widget, 'peak')).toHaveText('none: the group keeps up');
  await expect(status).toContainText('Consumers working: 4 of 4');

  await widget.getByRole('radio', { name: 'Steady' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(widget.getByRole('radio', { name: 'Burst' })).toBeChecked();
  await expect(stat(widget, 'peak')).toHaveText('20,000 messages at 30 s');
  await expect(stat(widget, 'drain')).toHaveText('100 s after the peak');
  await expect(stat(widget, 'wait')).toHaveText('about 20 s');
  await expect(status).toContainText('Peak lag: 20,000 messages at 30 s');

  await page.keyboard.press('ArrowRight');
  await expect(widget.getByRole('radio', { name: 'More consumers than partitions' })).toBeChecked();
  await expect(stat(widget, 'working')).toHaveText('4 of 6, 2 idle');
  await expect(stat(widget, 'drain')).toContainText('cannot catch up');
  await expect(widget.locator('.qb-consumer[data-state="idle"]')).toHaveCount(2);

  // One more consumer changes nothing but the idle count.
  const peakBefore = await stat(widget, 'peak').textContent();
  await widget.getByRole('slider', { name: 'Consumers in the group' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(stat(widget, 'working')).toHaveText('4 of 7, 3 idle');
  await expect(status).toContainText('4 of 7, 3 idle');
  await expect(stat(widget, 'peak')).toHaveText(peakBefore ?? '');

  // More partitions let all seven work, and the group keeps up.
  await widget.getByRole('slider', { name: 'Partitions' }).focus();
  await page.keyboard.press('End');
  await expect(stat(widget, 'working')).toHaveText('7 of 7');
  await expect(stat(widget, 'peak')).toHaveText('none: the group keeps up');

  await widget.getByRole('slider', { name: 'Consumers in the group' }).focus();
  await page.keyboard.press('Home');
  await expect(stat(widget, 'wait')).toHaveText('unbounded: nothing reads the topic');
  await expect(widget).toContainText('No consumers: nothing reads the topic.');
  await expect(widget).not.toContainText(/NaN|Infinity/);
});

test('queue widget: the burst rate slider is disabled with the burst off, and focus stays on the toggle', async ({
  page,
}) => {
  const widget = await queueWidget(page);
  const toggle = widget.getByRole('checkbox', { name: /A burst/ });
  const rate = widget.getByRole('slider', { name: 'Burst rate' });
  await expect(rate).toBeDisabled();
  await toggle.focus();
  await page.keyboard.press('Space');
  await expect(rate).toBeEnabled();
  await expect(stat(widget, 'peak')).toHaveText('20,000 messages at 30 s');
  await page.keyboard.press('Space');
  await expect(rate).toBeDisabled();
  await expect(toggle).toBeFocused();
  await expect(stat(widget, 'peak')).toHaveText('none: the group keeps up');
});

test.describe('queue widget at 375 px with reduced motion', () => {
  test.use({ viewport: { width: 375, height: 812 }, reducedMotion: 'reduce' });

  for (const theme of ['light', 'dark'] as const) {
    test(`fits mid-interaction, ${theme}`, async ({ page }) => {
      const widget = await queueWidget(page, theme);
      await widget.getByRole('radio', { name: 'More consumers than partitions' }).check();
      await widget.getByRole('slider', { name: 'Consumers in the group' }).focus();
      await page.keyboard.press('End');
      await expect(stat(widget, 'working')).toHaveText('4 of 12, 8 idle');
      await noPageScroll(page);
      const box = await widget.boundingBox();
      expect(box && box.x >= 0 && box.x + box.width <= 375).toBe(true);
    });
  }
});

test('the cheatsheet lists the four Week 6 lessons', async ({ page }) => {
  await page.goto('/cheatsheet');
  const main = page.locator('main');
  for (const title of [
    'Monolith vs microservices',
    'Event-driven architecture and queues (Kafka, RabbitMQ)',
    'Structural design patterns, with TypeScript LLD exercises',
    'Case studies: ride location updates, payment idempotency, region failover',
  ]) {
    await expect(main.getByRole('link', { name: title, exact: true })).toBeVisible();
  }
});

test('the mock interview page lists both Week 6 prompts', async ({ page }) => {
  await page.goto('/mock');
  await expect(page.locator('[data-mock="notification-service"]')).toContainText(
    'A notification service (push, email, SMS)',
  );
  await expect(page.locator('[data-mock="event-bus"]')).toContainText(
    'A typed in-process event bus in TypeScript',
  );
  await expect(page.locator('[data-mock="event-bus"]')).toContainText('Best after Week 6');
});

test('code exercise: the draft survives a reload, the solution opens, the rubric scores, Copy for review', async ({
  context,
  page,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await seed(page, unlocked(), L25);
  let exercise = await openExercise(page, 'payment-adapter');
  const answer = () => exercise.getByRole('textbox', { name: /Your answer/ });
  await expect(answer()).toHaveValue(/export interface PaymentGateway/);
  // The prompt keeps prose styling: its requirements read as a numbered list.
  expect(
    await exercise
      .locator('ol')
      .first()
      .evaluate((el) => getComputedStyle(el).listStyleType),
  ).toBe('decimal');

  await answer().fill('export class LarkPayAdapter {}\n');
  // Typed just before the reload, inside the save delay: kept by the flush on pagehide.
  await answer().press('End');
  await page.keyboard.type('// last line');
  await page.reload();
  exercise = await openExercise(page, 'payment-adapter');
  await expect(answer()).toHaveValue('export class LarkPayAdapter {}\n// last line');

  const summary = exercise.locator('summary');
  await summary.focus();
  await page.keyboard.press('Enter');
  await expect(exercise.locator('details')).toHaveAttribute('open', '');
  await expect(summary).toHaveText('Hide reference solution');
  await expect(exercise.locator('details pre')).toContainText('class WrenPayAdapter');

  await exercise.getByRole('checkbox', { name: /Checkout depends only on/ }).focus();
  await page.keyboard.press('Space');
  await expect(exercise.locator('[data-lld-score]')).toHaveText('(2/9)');
  await expect(exercise.getByRole('status')).toHaveText('Self-score: 2 of 9.');

  await exercise.getByRole('button', { name: 'Copy for review' }).click();
  await expect(exercise.getByRole('status')).toContainText('Copied');
  const clipboard = await page.evaluate(() => navigator.clipboard.readText());
  expect(clipboard).toContain(
    '# Code design exercise review: Two payment providers behind one interface',
  );
  expect(clipboard).toContain('Write `LarkPayAdapter` and `WrenPayAdapter`');
  expect(clipboard).toContain('```ts\nexport class LarkPayAdapter {}\n// last line\n```');
  expect(clipboard).toContain('- [x] Checkout depends only on `PaymentGateway`');
  expect(clipboard).toContain('**Self-score:** 2/9');
  expect(clipboard).not.toContain('class WrenPayAdapter implements');
});

test('code exercise: when the clipboard is blocked, Copy for review falls back to manual copy', async ({
  context,
  page,
}) => {
  await context.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: () => Promise.reject(new DOMException('Denied', 'NotAllowedError')) },
    });
  });
  await seed(page, unlocked(), L25);
  const exercise = await openExercise(page, 'permission-composite');
  await exercise.getByRole('button', { name: 'Copy for review' }).click();
  const dialog = page.getByRole('dialog', { name: 'Copy your answers' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('textbox', { name: 'Review Markdown' })).toHaveValue(
    /# Code design exercise review: Nested permission groups/,
  );
  await dialog.getByRole('button', { name: 'Close' }).click();
  await expect(dialog).toBeHidden();
  await expect(exercise.getByRole('button', { name: 'Copy for review' })).toBeFocused();
});

test('code exercise: saved progress for an exercise the site no longer has is ignored', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const lld = {
    'retired-exercise': {
      draft: 'old',
      selfScore: ['gone'],
      updatedAt: '2026-12-01T00:00:00.000Z',
    },
    'timeout-retry-decorator': { draft: 'const mine = 1;', selfScore: ['shape', 'gone'] },
  };
  await seed(page, unlocked('system', { lld }), L25);
  const exercise = await openExercise(page, 'timeout-retry-decorator');
  await expect(exercise.getByRole('textbox', { name: /Your answer/ })).toHaveValue(
    'const mine = 1;',
  );
  await expect(exercise.locator('[data-lld-score]')).toHaveText('(1/8)');
  expect(errors).toEqual([]);
});

test.describe('code exercises at 375 px with reduced motion', () => {
  test.use({ viewport: { width: 375, height: 812 }, reducedMotion: 'reduce' });

  for (const theme of ['light', 'dark'] as const) {
    test(`code scrolls inside its own box, never the page, ${theme}`, async ({ page }) => {
      await seed(page, unlocked(theme), L25);
      const exercise = await openExercise(page, 'timeout-retry-decorator');
      await exercise.locator('summary').click();
      const starter = exercise.locator('[data-lld-starter] pre');
      await expect(starter).toBeVisible();
      await expect(exercise.locator('details pre')).toBeVisible();
      await noPageScroll(page);
      for (const code of [starter, exercise.locator('details pre')]) {
        const box = await code.evaluate((el) => ({
          overflow: getComputedStyle(el).overflowX,
          scrolls: el.scrollWidth > el.clientWidth,
          right: el.getBoundingClientRect().right,
        }));
        expect(box.overflow).toBe('auto');
        expect(box.scrolls).toBe(true);
        expect(box.right).toBeLessThanOrEqual(375);
      }
      const answer = await exercise
        .getByRole('textbox', { name: /Your answer/ })
        .evaluate((el) => el.getBoundingClientRect().right);
      expect(answer).toBeLessThanOrEqual(375);
    });
  }
});
