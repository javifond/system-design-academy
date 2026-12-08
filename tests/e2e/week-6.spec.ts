import { expect, test, type Locator, type Page } from '@playwright/test';
import { seed, submittedState } from './helpers';

const L25 = '/lessons/structural-design-patterns';

// Lessons 23–26 sit behind Lesson 22, which this worktree does not have, so skip the lock.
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

test('code exercise: the draft survives a reload, the solution opens, the rubric scores, Copy for review', async ({
  context,
  page,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await seed(page, unlocked(), L25);
  let exercise = await openExercise(page, 'payment-adapter');
  const answer = () => exercise.getByRole('textbox', { name: /Your answer/ });
  await expect(answer()).toHaveValue(/export interface PaymentGateway/);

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
  await expect(exercise.locator('[data-lld-score]')).toHaveText('(2/8)');
  await expect(exercise.getByRole('status')).toHaveText('Self-score: 2 of 8.');

  await exercise.getByRole('button', { name: 'Copy for review' }).click();
  await expect(exercise.getByRole('status')).toContainText('Copied');
  const clipboard = await page.evaluate(() => navigator.clipboard.readText());
  expect(clipboard).toContain(
    '# Code design exercise review: Two payment providers behind one interface',
  );
  expect(clipboard).toContain('Write `LarkPayAdapter` and `WrenPayAdapter`');
  expect(clipboard).toContain('```ts\nexport class LarkPayAdapter {}\n// last line\n```');
  expect(clipboard).toContain('- [x] Checkout depends only on `PaymentGateway`');
  expect(clipboard).toContain('**Self-score:** 2/8');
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
