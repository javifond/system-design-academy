import { expect, test } from '@playwright/test';
import { COURSES, getCourse } from '../../src/data/curriculum';
import { FOUNDATIONS, HARNESS, lessonPath } from './helpers';

test.use({ colorScheme: 'light' });

test('desktop sidebar lists only the current course’s lessons, under their weeks', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  for (const { slug, weeks, lessons } of COURSES) {
    await page.goto(`/courses/${slug}`);
    const sidebar = page.getByRole('complementary', { name: 'Curriculum' });
    await expect(sidebar).toBeVisible();
    await expect(sidebar.locator('[data-lesson-slug]')).toHaveCount(lessons.length);
    await expect(sidebar.getByRole('heading', { level: 2 })).toHaveCount(weeks.length);
  }
});

test('shared pages list the courses in the sidebar', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/glossary');
  const sidebar = page.getByRole('complementary', { name: 'All courses' });
  await expect(sidebar.getByRole('link')).toHaveCount(COURSES.length);
  await sidebar.getByRole('link', { name: 'Harness engineering' }).click();
  await expect(page).toHaveURL(HARNESS);
});

test('the header links to the course’s own pages, and to mocks only where there are some', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  const labels = () =>
    page.getByRole('banner').getByRole('navigation', { name: 'Sections' }).getByRole('link');
  await page.goto(lessonPath('request-path'));
  await expect(labels()).toHaveText([
    'Plan',
    'Cheatsheet',
    'Questions',
    'Mock interviews',
    'Flashcards',
    'Glossary',
  ]);
  await labels().filter({ hasText: 'Plan' }).click();
  await expect(page).toHaveURL(`${FOUNDATIONS}/plan`);
  await page.goto(HARNESS);
  await expect(labels()).toHaveText(['Plan', 'Cheatsheet', 'Questions', 'Flashcards', 'Glossary']);
  await page.goto('/');
  await expect(labels()).toHaveText(['Flashcards', 'Glossary']);
});

test('theme toggle cycles and persists across reload', async ({ page }) => {
  await page.goto('/');
  const html = page.locator('html');
  await expect(html).toHaveAttribute('data-theme', 'light');
  const toggle = page.getByRole('button', { name: /^Theme:/ });
  await toggle.click();
  await expect(html).toHaveAttribute('data-theme-pref', 'light');
  await toggle.click();
  await expect(html).toHaveAttribute('data-theme', 'dark');
  await page.reload();
  await expect(html).toHaveAttribute('data-theme', 'dark');
  await expect(page.getByRole('button', { name: /^Theme: dark/ })).toBeVisible();
});

test('mobile menu opens the curriculum in a dialog and Escape closes it', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(FOUNDATIONS);
  await expect(page.getByRole('complementary', { name: 'Curriculum' })).toBeHidden();
  await page.getByRole('button', { name: 'Menu' }).click();
  const dialog = page.getByRole('dialog', { name: 'Navigation' });
  await expect(dialog).toBeVisible();
  await expect(dialog.locator('[data-lesson-slug]')).toHaveCount(
    getCourse('foundations').lessons.length,
  );
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
});

for (const width of [768, 1024]) {
  test(`the header stays on one line at ${String(width)} px, with the most links it can have`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto(`${FOUNDATIONS}/mock`);
    const name = page.getByRole('banner').getByRole('link', { name: 'System Design Academy' });
    const box = await name.boundingBox();
    expect(box?.height).toBeLessThan(30);
  });
}
