import { expect, test, type Page } from '@playwright/test';
import { FOUNDATIONS, HARNESS, lessonPath, seed, submittedState } from './helpers';
import { WRITTEN_SLUGS } from './written';
import { getCourse } from '../../src/data/curriculum';
import { MOCKS } from '../../src/data/mocks';

const L1 = lessonPath('request-path');
const ROUTES = [
  '/',
  FOUNDATIONS,
  HARNESS,
  `${HARNESS}/plan`,
  `${HARNESS}/cheatsheet`,
  L1,
  '/glossary',
  `${FOUNDATIONS}/cheatsheet`,
  '/flashcards',
  `${FOUNDATIONS}/plan`,
  `${FOUNDATIONS}/mock`,
  `${FOUNDATIONS}/mock/url-shortener`,
  `${FOUNDATIONS}/questions`,
  '/offline',
  '/nope',
];
const WRITTEN_LESSONS = WRITTEN_SLUGS.map((slug) => lessonPath(slug));

/** Scrolls to the bottom in steps so lazy content (islands, Mermaid) renders before measuring. */
async function scrollThrough(page: Page): Promise<void> {
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < height; y += 700) {
    await page.evaluate((top) => {
      window.scrollTo(0, top);
    }, y);
    await page.waitForTimeout(50);
  }
  await page.waitForTimeout(500);
}

test('an old lesson address is not found, and the page links home', async ({ page }) => {
  const response = await page.goto('/lessons/request-path');
  expect(response?.status()).toBe(404);
  await page.locator('main').getByRole('link', { name: 'Back to the home page' }).click();
  await expect(page).toHaveURL('/');
});

test('home renders', async ({ page }) => {
  await page.goto('/');
  await expect(
    page.getByRole('heading', { level: 1, name: 'System Design Academy' }),
  ).toBeVisible();
});

test.describe('at 375 px', () => {
  test.use({ viewport: { width: 375, height: 812 } });

  for (const route of ROUTES) {
    test(`${route} has a heading and no horizontal scroll`, async ({ page }) => {
      const response = await page.goto(route);
      expect(response?.status()).toBe(route === '/nope' ? 404 : 200);
      await expect(page.locator('main h1').first()).toBeVisible();
      await scrollThrough(page);
      const width = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(width).toBeLessThanOrEqual(375);
    });
  }

  for (const lesson of WRITTEN_LESSONS) {
    test(`${lesson}, unlocked, has no horizontal scroll`, async ({ page }) => {
      await seed(
        page,
        submittedState([], { settings: { skipLock: true, theme: 'system' } }),
        lesson,
      );
      await expect(page.locator('main h1').first()).toBeVisible();
      await scrollThrough(page);
      const width = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(width).toBeLessThanOrEqual(375);
    });
  }
});

test('the cheatsheet collects each written lesson', async ({ page }) => {
  await page.goto(`${FOUNDATIONS}/cheatsheet`);
  await expect(
    page.getByText('Most of a first request’s latency is round trips', { exact: false }),
  ).toBeVisible();
  for (const { slug, title } of getCourse('foundations').lessons) {
    expect(WRITTEN_SLUGS).toContain(slug);
    await expect(
      page.locator('main').getByRole('link', { name: title, exact: true }),
    ).toBeVisible();
  }
  await expect(page.getByRole('table', { name: 'Numbers to remember' })).toContainText('243×');
});

test('the mock interview page lists a system design and a code design prompt', async ({ page }) => {
  await page.goto(`${FOUNDATIONS}/mock`);
  // Derived from the data, so each week's new mocks need no edit here.
  await expect(page.locator('[data-mock]')).toHaveCount(MOCKS.length);
  await expect(page.locator('main')).toContainText('System design interview');
  await expect(page.locator('main')).toContainText('Code design interview');
});

test('blocked storage: a banner explains, and the quiz still works in memory', async ({
  context,
  page,
}) => {
  await context.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      get() {
        throw new DOMException('Storage is disabled', 'SecurityError');
      },
    });
  });
  await page.goto('/');
  await expect(
    page.getByText("Progress can't be saved in this browser", { exact: false }),
  ).toBeVisible();

  await page.goto(L1);
  await page.locator('#quiz').scrollIntoViewIfNeeded();
  await expect(page.locator('#quiz astro-island')).not.toHaveAttribute('ssr', /.*/);
  await page.getByRole('radio', { name: /^B\)/ }).check();
  await page
    .getByRole('textbox', { name: 'Your answer' })
    .nth(0)
    .fill('Retry storm and no idempotency key.');
  await page
    .getByRole('textbox', { name: 'Your answer' })
    .nth(1)
    .fill('CDN for the shell; never cache price.');
  await page.getByRole('button', { name: 'Submit answers' }).click();
  await expect(page.getByText('Correct', { exact: true })).toBeVisible();
});

test('corrupt storage: progress resets with a notice and a backup', async ({ context, page }) => {
  await context.addInitScript(() => {
    if (!sessionStorage.getItem('seeded')) {
      localStorage.setItem('sda:v1', '{oops');
      sessionStorage.setItem('seeded', '1');
    }
  });
  await page.goto('/');
  await expect(
    page.getByText('Your saved progress was unreadable', { exact: false }),
  ).toBeVisible();
  await expect(page.locator('[data-course-progress]').first()).toContainText('0/9');
  const backups = await page.evaluate(() =>
    Object.keys(localStorage).filter((key) => key.startsWith('sda:v1:corrupt:')),
  );
  expect(backups).toHaveLength(1);
});
