import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator, type Page } from '@playwright/test';
import { FOUNDATIONS, HARNESS, L1, lessonPath, seed, submittedState } from './helpers';
import { WRITTEN_SLUGS, skipUntilWritten } from './written';

/** WCAG 2.1 levels A and AA. */
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];
const THEMES = ['light', 'dark'] as const;
type Theme = (typeof THEMES)[number];

const ROUTES = [
  '/',
  FOUNDATIONS,
  HARNESS,
  `${HARNESS}/plan`,
  `${HARNESS}/cheatsheet`,
  '/glossary',
  `${FOUNDATIONS}/cheatsheet`,
  '/flashcards',
  `${FOUNDATIONS}/plan`,
  `${FOUNDATIONS}/mock`,
  `${FOUNDATIONS}/mock/url-shortener`,
  `${HARNESS}/questions`,
  '/offline',
  '/nope',
];
/** Every widget, by its lesson and figure class. */
const WIDGETS: readonly [slug: string, figure: string][] = [
  ['request-path', 'figure.lc'],
  ['capacity-and-scaling', 'figure.av'],
  ['apis-and-realtime', 'figure.tt'],
  ['storage-and-transactions', 'figure.iso'],
  ['replication-and-sharding', 'figure.rl'],
  ['replication-and-sharding', 'figure.hr'],
  ['consistency-and-caching', 'figure.ce'],
  ['availability-and-resiliency', 'figure.cb'],
  ['services-and-events', 'figure.qb'],
];

function unlocked(theme: Theme, extra: Record<string, unknown> = {}): Record<string, unknown> {
  return submittedState([], { settings: { skipLock: true, theme }, ...extra });
}

/** Scrolls to the bottom in steps so lazy islands and Mermaid diagrams render before the scan. */
async function scrollThrough(page: Page): Promise<void> {
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < height; y += 700) {
    await page.evaluate((top) => {
      window.scrollTo(0, top);
    }, y);
    await page.waitForTimeout(40);
  }
  await page.waitForTimeout(400);
}

/** Scrolls to an island (or the element holding it) and waits until React owns it. */
async function hydrated(page: Page, target: Locator): Promise<void> {
  await target.scrollIntoViewIfNeeded();
  const island = page.locator('astro-island', { has: target }).or(target.locator('astro-island'));
  await expect(island.first()).not.toHaveAttribute('ssr', /.*/);
}

async function expectNoViolations(page: Page): Promise<void> {
  // Scan the settled state: mid-transition colours are blends that no one reads.
  await page.waitForFunction(() =>
    document
      .getAnimations()
      .every(
        (animation) =>
          animation.playState !== 'running' ||
          animation.effect?.getTiming().iterations === Infinity,
      ),
  );
  const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  const found = violations.map((v) => ({
    rule: v.id,
    impact: v.impact,
    help: v.help,
    nodes: v.nodes.slice(0, 4).map((n) => n.target.join(' ')),
    first: v.nodes[0]?.any[0]?.message ?? v.nodes[0]?.failureSummary,
    count: v.nodes.length,
  }));
  expect(found).toEqual([]);
}

test('two copy dialogs on one page keep unique ids, each named by its own heading', async ({
  page,
  context,
}) => {
  await context.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: () => Promise.reject(new DOMException('Denied', 'NotAllowedError')) },
    });
  });
  // Lesson 9 with its quiz submitted: the quiz's dialog is mounted; a code exercise opens another.
  const L9 = 'lld-and-case-studies';
  skipUntilWritten(L9);
  await seed(
    page,
    submittedState([L9], { settings: { skipLock: true, theme: 'light' } }),
    lessonPath(L9),
  );
  await openQuiz(page);
  await expect(page.locator('[data-model-answer]').first()).toBeVisible();
  const exercise = page.locator('[data-lld]').first();
  await hydrated(page, exercise);
  await exercise.getByRole('button', { name: 'Copy for review' }).click();
  const open = page.locator('dialog[open]');
  await expect(open).toHaveCount(1);
  expect(await page.locator('dialog[aria-labelledby]').count()).toBeGreaterThan(1);

  const duplicates = await page.evaluate(() => {
    const counts = new Map<string, number>();
    for (const el of document.querySelectorAll('[id]'))
      counts.set(el.id, (counts.get(el.id) ?? 0) + 1);
    return [...counts].filter(([, n]) => n > 1).map(([id, n]) => `${id} ×${String(n)}`);
  });
  expect(duplicates).toEqual([]);
  const ownHeading = await open.evaluate(
    (dialog) =>
      document.getElementById(dialog.getAttribute('aria-labelledby') ?? '')?.closest('dialog') ===
      dialog,
  );
  expect(ownHeading).toBe(true);
});

for (const theme of THEMES) {
  test.describe(`axe, ${theme}`, () => {
    for (const route of ROUTES) {
      test(route, async ({ page }) => {
        await seed(page, unlocked(theme), route);
        await scrollThrough(page);
        await expectNoViolations(page);
      });
    }

    for (const slug of WRITTEN_SLUGS) {
      test(lessonPath(slug), async ({ page }) => {
        await seed(page, unlocked(theme), lessonPath(slug));
        await scrollThrough(page);
        await expectNoViolations(page);
      });
    }

    test('a locked lesson', async ({ page }) => {
      skipUntilWritten('capacity-and-scaling');
      await seed(
        page,
        submittedState([], { settings: { skipLock: false, strictOrder: true, theme } }),
        lessonPath('capacity-and-scaling'),
      );
      await expect(page.locator('[data-lock-overlay]')).toBeVisible();
      await expectNoViolations(page);
    });

    test('search open with results', async ({ page }) => {
      await seed(page, unlocked(theme), '/');
      await page.waitForFunction(() => document.querySelector('[data-search-ready]') !== null);
      await page.keyboard.press('Control+K');
      const dialog = page.getByRole('dialog', { name: 'Search' });
      await dialog.getByRole('combobox', { name: 'Search lessons and glossary' }).fill('DNS');
      await expect(dialog.getByRole('option').first()).toBeVisible();
      await expectNoViolations(page);
    });

    test('mobile navigation open', async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 812 });
      await seed(page, unlocked(theme), lessonPath(L1));
      await page.getByRole('button', { name: 'Menu' }).click();
      await expect(page.getByRole('dialog', { name: 'Navigation' })).toBeVisible();
      await expectNoViolations(page);
    });

    test('a quiz after submit', async ({ page, context }) => {
      await context.grantPermissions(['clipboard-read', 'clipboard-write']);
      await seed(page, unlocked(theme), lessonPath(L1));
      await openQuiz(page);
      await answerQuiz(page);
      await page.getByRole('button', { name: 'Submit answers' }).click();
      await expect(page.locator('[data-model-answer]').first()).toBeVisible();
      await expectNoViolations(page);
    });

    test('the manual-copy dialog', async ({ page, context }) => {
      await context.addInitScript(() => {
        Object.defineProperty(navigator, 'clipboard', {
          configurable: true,
          value: { writeText: () => Promise.reject(new DOMException('Denied', 'NotAllowedError')) },
        });
      });
      await seed(page, unlocked(theme), lessonPath(L1));
      await openQuiz(page);
      await answerQuiz(page);
      await page.getByRole('button', { name: 'Submit answers' }).click();
      await page.getByRole('button', { name: 'Copy for review' }).click();
      await expect(page.getByRole('dialog', { name: 'Copy your answers' })).toBeVisible();
      await expectNoViolations(page);
    });

    test('a mock interview running, then its results', async ({ page }) => {
      await seed(page, unlocked(theme), `${FOUNDATIONS}/mock`);
      await page
        .getByRole('button', { name: /^Start interview/ })
        .first()
        .click();
      await expect(page.locator('[data-mock-running]')).toBeVisible();
      await page.getByRole('textbox').first().fill('Requirements: live scores within a second.');
      await expectNoViolations(page);

      await page.getByRole('button', { name: 'End interview' }).click();
      await expect(page.getByRole('dialog')).toBeVisible();
      await expectNoViolations(page);
      await page.getByRole('dialog').getByRole('button', { name: 'End interview' }).click();
      await expect(page.locator('[data-mock-results]')).toBeVisible();
      await expectNoViolations(page);
    });

    test('the reset-progress confirmation', async ({ page }) => {
      await seed(page, unlocked(theme), '/');
      const reset = page.getByRole('button', { name: 'Reset progress' });
      await hydrated(page, reset);
      await expect(reset).toBeEnabled();
      await reset.click();
      await expect(page.getByRole('dialog', { name: 'Reset all progress?' })).toBeVisible();
      await expectNoViolations(page);
    });

    test('a flashcard with its answer shown', async ({ page }) => {
      await seed(
        page,
        submittedState([L1], { settings: { skipLock: true, theme } }),
        '/flashcards',
      );
      const show = page.getByRole('button', { name: 'Show answer' });
      await show.click();
      await expect(show).toBeHidden();
      await expectNoViolations(page);
    });

    test('the update prompt', async ({ page }) => {
      await seed(page, unlocked(theme), '/');
      // Service workers are blocked outside offline.spec.ts, so open the prompt as the worker would.
      await page.evaluate(() => {
        const root = document.querySelector<HTMLElement>('[data-update-prompt]');
        const actions = root?.querySelector<HTMLElement>('[data-update-actions]');
        const message = root?.querySelector<HTMLElement>('[data-update-message]');
        if (!root || !actions || !message) throw new Error('No update prompt');
        root.dataset['open'] = 'true';
        actions.hidden = false;
        message.textContent = 'A new version of the course is ready.';
      });
      await expect(page.getByRole('button', { name: 'Reload to update' })).toBeVisible();
      await expectNoViolations(page);
    });

    test('a code exercise with its solution open', async ({ page }) => {
      skipUntilWritten('lld-and-case-studies');
      await seed(page, unlocked(theme), lessonPath('lld-and-case-studies'));
      const exercise = page.locator('[data-lld]').first();
      await hydrated(page, exercise);
      await exercise.locator('summary').click();
      await expect(exercise.locator('details')).toHaveAttribute('open', '');
      await exercise.getByRole('checkbox').first().check();
      await expectNoViolations(page);
    });

    for (const [slug, figure] of WIDGETS) {
      test(`widget mid-interaction: ${slug} ${figure}`, async ({ page }) => {
        skipUntilWritten(slug);
        await seed(page, unlocked(theme), lessonPath(slug));
        const widget = page.locator(figure).first();
        await hydrated(page, widget);
        await interact(widget);
        await expectNoViolations(page);
      });
    }
  });
}

async function openQuiz(page: Page): Promise<void> {
  await page.locator('#quiz').scrollIntoViewIfNeeded();
  await expect(page.locator('#quiz astro-island')).not.toHaveAttribute('ssr', /.*/);
}

async function answerQuiz(page: Page): Promise<void> {
  await page.getByRole('radio', { name: /^B\)/ }).check();
  await page
    .getByRole('textbox', { name: 'Your answer' })
    .nth(0)
    .fill('Retry storm; idempotency key.');
  await page.getByRole('textbox', { name: 'Your answer' }).nth(1).fill('CDN for the shell only.');
}

/** Picks another option in the widget's first choice group, then presses its first two buttons. */
async function interact(widget: Locator): Promise<void> {
  const radios = widget.getByRole('radio');
  if ((await radios.count()) > 1) await radios.nth(1).check();
  for (let i = 0; i < 2; i++) {
    const button = widget.getByRole('button', { disabled: false }).nth(i);
    if ((await button.count()) === 0) break;
    await button.click();
  }
}
