import { expect, test } from '@playwright/test';
import { L1, lessonPath, seed, submittedState } from './helpers';

const deck = (page: import('@playwright/test').Page) =>
  page.locator('[data-deck][data-ready="true"]');
const count = (page: import('@playwright/test').Page, name: 'due' | 'new' | 'reviewed') =>
  page.locator(`[data-count="${name}"]`);

test('with no submitted quiz the deck is empty and points to the next lesson', async ({ page }) => {
  await page.goto('/flashcards');
  await expect(deck(page)).toContainText('Cards join your deck when you submit a lesson’s quiz');
  await expect(deck(page).getByRole('link', { name: /foundations, Lesson 1/ })).toHaveAttribute(
    'href',
    lessonPath(L1),
  );
});

test('a submitted lesson’s cards can be reviewed, and the review survives a reload', async ({
  page,
}) => {
  await seed(page, submittedState([L1]), '/flashcards');
  await expect(deck(page)).toBeVisible();
  const fresh = Number(await count(page, 'new').textContent());
  expect(fresh).toBeGreaterThanOrEqual(9);

  await page.getByRole('button', { name: 'Show answer' }).click();
  await page.getByRole('button', { name: /^Good/ }).click();
  await expect(count(page, 'new')).toHaveText(String(fresh - 1));
  await expect(count(page, 'reviewed')).toHaveText('1');

  await page.reload();
  await expect(deck(page)).toBeVisible();
  await expect(count(page, 'new')).toHaveText(String(fresh - 1));
});

test('card fronts carry no term tooltips that would give the answer away', async ({ page }) => {
  await seed(page, submittedState([L1]), '/flashcards');
  await expect(deck(page)).toBeVisible();
  await expect(page.locator('[data-card-front] abbr.term')).toHaveCount(0);
});

test('Again keeps the card in today’s session; the keyboard runs the whole deck to “all caught up”', async ({
  page,
}) => {
  await seed(page, submittedState([L1]), '/flashcards');
  await expect(deck(page)).toBeVisible();
  const fresh = Number(await count(page, 'new').textContent());

  await page.keyboard.press('Space');
  await page.keyboard.press('1'); // Again
  await expect(count(page, 'new')).toHaveText(String(fresh - 1));
  await expect(count(page, 'due')).toHaveText('1');

  for (let i = 0; i < fresh; i += 1) {
    await page.keyboard.press('Space');
    await page.keyboard.press('3'); // Good
  }
  await expect(deck(page)).toContainText('All caught up');
  await expect(deck(page)).toContainText('Next review');
});

test('a deck left open past midnight schedules from the new day', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-08T23:55:00') });
  await seed(page, submittedState([L1]), '/flashcards');
  await expect(deck(page)).toBeVisible();
  await page.clock.fastForward('10:00');
  await page.getByRole('button', { name: 'Show answer' }).click();
  await page.getByRole('button', { name: /^Good/ }).click();
  await expect(count(page, 'reviewed')).toHaveText('1');
  const dues = await page.evaluate(() => {
    const saved = JSON.parse(localStorage.getItem('sda:v1') ?? '{}') as {
      cards?: Record<string, { due: string }>;
    };
    return Object.values(saved.cards ?? {}).map((card) => card.due);
  });
  // Good on a new card is due the next day: 10 Dec, counted from 9 Dec, not from the day the page opened.
  expect(dues).toEqual(['2026-12-10']);
});

test('keyboard focus stays in the card when the answer shows and when the deck is done', async ({
  page,
}) => {
  await seed(page, submittedState([L1]), '/flashcards');
  await expect(deck(page)).toBeVisible();
  await page.getByRole('button', { name: 'Show answer' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('[data-card-back]')).toBeFocused();

  for (let i = 0; i < 80 && (await page.locator('[data-card-front]').count()) > 0; i++) {
    if (await page.getByRole('button', { name: 'Show answer' }).isVisible())
      await page.keyboard.press('Space');
    await page.keyboard.press('4');
  }
  await expect(deck(page)).toContainText('All caught up');
  await expect(page.locator('[data-deck-done]')).toBeFocused();
});

test('the course filter narrows the deck, and says so when a course has no cards yet', async ({
  page,
}) => {
  await seed(page, submittedState([L1]), '/flashcards');
  const fresh = deck(page).locator('[data-count="new"]');
  const all = await fresh.textContent();
  const filter = page.getByLabel('Course', { exact: true });
  await filter.selectOption('System design foundations');
  await expect(fresh).toHaveText(all ?? '');
  await filter.selectOption('Harness engineering');
  await expect(deck(page)).toContainText('No cards from this course yet.');
  await filter.selectOption('All courses');
  await expect(fresh).toHaveText(all ?? '');
});
