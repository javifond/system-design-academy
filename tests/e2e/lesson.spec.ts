import { expect, test, type Page } from '@playwright/test';
import { lessonPath } from './helpers';

const L1 = lessonPath('request-path');

/** Scrolls to the quiz (it hydrates when visible) and waits until React owns it. */
async function openQuiz(page: Page): Promise<void> {
  await page.locator('#quiz').scrollIntoViewIfNeeded();
  await expect(page.locator('#quiz astro-island')).not.toHaveAttribute('ssr', /.*/);
}

async function answerAll(page: Page): Promise<void> {
  await page.getByRole('radio', { name: /^B\)/ }).check();
  await page
    .getByRole('textbox', { name: 'Your answer' })
    .nth(0)
    .fill('Immediate retries caused a retry storm; add an idempotency key.');
  await page
    .getByRole('textbox', { name: 'Your answer' })
    .nth(1)
    .fill('Use a CDN for the static shell; never cache price or stock.');
}

test('lesson 1 shows the template sections in order', async ({ page }) => {
  await page.goto(L1);
  const article = page.locator('article');
  await expect(article.locator('[data-lesson-header]')).toContainText('Week 1 · Lesson 1 of 3');
  const headings = await article.locator('h2').allTextContents();
  expect(headings.map((h) => h.trim())).toEqual([
    'Real-life simile',
    'Deep dive',
    'Production scenario',
    'Interview cheat sheet',
    'Quiz',
    'Sources',
  ]);
});

test('quiz hides answers until all three are submitted, then reveals them and names the next lesson', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto(L1);
  await openQuiz(page);
  const submit = page.getByRole('button', { name: 'Submit answers' });
  await expect(submit).toBeDisabled();
  await expect(page.getByText('Model answer', { exact: true })).toHaveCount(0);
  await expect(page.locator('[data-explanation]')).toHaveCount(0);

  await answerAll(page);
  await page.waitForTimeout(600); // draft debounce
  await page.reload();
  await openQuiz(page);
  await expect(page.getByRole('radio', { name: /^B\)/ })).toBeChecked();
  await expect(page.getByRole('textbox', { name: 'Your answer' }).nth(0)).toHaveValue(
    /retry storm/,
  );

  await page.getByRole('button', { name: 'Submit answers' }).click();
  await expect(page.getByText('Correct', { exact: true })).toBeVisible();
  await expect(page.locator('[data-explanation]')).toHaveCount(4);
  await expect(page.locator('[data-model-answer]')).toHaveCount(2);

  const score = page.locator('[data-rubric-score]').first();
  const before = await score.textContent();
  await page
    .locator('[data-model-answer]')
    .first()
    .locator('xpath=following-sibling::fieldset[1]')
    .getByRole('checkbox')
    .first()
    .check();
  await expect(score).not.toHaveText(before ?? '');

  await page.getByRole('button', { name: 'Copy for review' }).click();
  await expect(page.getByText(/^Copied\./)).toBeVisible();
  const clipboard = await page.evaluate(() => navigator.clipboard.readText());
  expect(clipboard).toContain('# Review request:');
  expect(clipboard).toContain('retry storm');

  await page.reload();
  await openQuiz(page);
  await expect(page.locator('[data-quiz-state="submitted"]')).toBeVisible();
  await expect(page.locator('[data-next-lesson]')).toContainText('Next, Lesson 2');
  await expect(
    page
      .getByRole('complementary', { name: 'Curriculum' })
      .locator('[data-lesson-slug="capacity-and-scaling"]'),
  ).toHaveAttribute('data-status', 'open');
});

test('lesson 2 is open in the sidebar on a fresh visit', async ({ page }) => {
  await page.goto(L1);
  const sidebar = page.getByRole('complementary', { name: 'Curriculum' });
  await expect(sidebar.locator('[data-lesson-slug="capacity-and-scaling"]')).toHaveAttribute(
    'data-status',
    'open',
  );
  await expect(sidebar.locator('[data-lesson-slug="request-path"]')).toHaveAttribute(
    'data-status',
    'open',
  );
});

test('sources are listed and citations link to them', async ({ page }) => {
  await page.goto(L1);
  const sources = page.locator('#sources');
  await expect(sources.locator('li')).not.toHaveCount(0);
  const cite = page.locator('sup.cite a').first();
  const target = await cite.getAttribute('href');
  expect(target).toMatch(/^#src-/);
  await expect(page.locator(target ?? '#missing')).toBeAttached();
});

test('a draft typed just before a reload is kept', async ({ page }) => {
  await page.goto(L1);
  await openQuiz(page);
  await page
    .getByRole('textbox', { name: 'Your answer' })
    .nth(0)
    .fill('Typed right before leaving');
  await page.reload(); // no wait: the debounce has not fired
  await openQuiz(page);
  await expect(page.getByRole('textbox', { name: 'Your answer' }).nth(0)).toHaveValue(
    'Typed right before leaving',
  );
});

test('when the clipboard is blocked, Copy for review shows the text selected for manual copy', async ({
  context,
  page,
}) => {
  await context.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: () => Promise.reject(new DOMException('Denied', 'NotAllowedError')) },
    });
  });
  await page.goto(L1);
  await openQuiz(page);
  await answerAll(page);
  await page.getByRole('button', { name: 'Submit answers' }).click();
  await page.getByRole('button', { name: 'Copy for review' }).click();

  const dialog = page.getByRole('dialog', { name: 'Copy your answers' });
  await expect(dialog).toBeVisible();
  const text = dialog.getByRole('textbox', { name: 'Review Markdown' });
  await expect(text).toHaveAttribute('readonly', '');
  await expect(text).toHaveValue(/# Review request:/);
  const selection = await text.evaluate((el: HTMLTextAreaElement) => ({
    start: el.selectionStart,
    end: el.selectionEnd,
    length: el.value.length,
  }));
  expect(selection).toEqual({ start: 0, end: selection.length, length: selection.length });
  await dialog.getByRole('button', { name: 'Close' }).click();
  await expect(dialog).toBeHidden();
});

test.describe('at 375 px', () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test('code in a quiz scrolls in its own box, before and after submitting', async ({ page }) => {
    await page.goto(lessonPath('threat-modelling'));
    const pageWidth = () => page.evaluate(() => document.documentElement.scrollWidth);
    const quiz = page.locator('#quiz');
    await quiz.scrollIntoViewIfNeeded();
    const code = quiz.locator('pre').first();
    await expect(code).toHaveAttribute('tabindex', '0');
    expect(await code.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeGreaterThan(0);
    expect(await pageWidth()).toBeLessThanOrEqual(375);

    await quiz.getByRole('radio').first().check();
    for (const answer of await quiz.getByRole('textbox').all()) await answer.fill('An answer.');
    await quiz.getByRole('button', { name: 'Submit answers' }).click();
    await expect(quiz.locator('[data-model-answer]').first()).toBeVisible();
    expect(await pageWidth()).toBeLessThanOrEqual(375);
  });

  test('diagrams keep a readable size and scroll inside their box', async ({ page }) => {
    await page.goto(L1);
    const diagram = page.locator('.mermaid-diagram').first();
    await diagram.scrollIntoViewIfNeeded(); // Mermaid renders when the diagram nears the viewport
    const box = diagram.locator('.mermaid-scroll');
    await expect(box.locator('svg')).toBeVisible();
    const size = await box.evaluate((el) => ({
      scrollWidth: el.scrollWidth,
      clientWidth: el.clientWidth,
      svgWidth: el.querySelector('svg')?.getBoundingClientRect().width ?? 0,
    }));
    expect(size.svgWidth).toBeGreaterThan(600);
    expect(size.scrollWidth).toBeGreaterThan(size.clientWidth);
    await expect(box).toHaveAttribute('tabindex', '0');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      375,
    );
  });
});
