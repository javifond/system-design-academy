import { expect, test, type Page } from '@playwright/test';
import { lessonPath } from './helpers';

type Motion = 'reduce' | 'no-preference';

/** Opens a lesson with the given motion setting and returns its first diagram's kind and viewBox. */
async function firstDiagram(page: Page, slug: string, reducedMotion: Motion) {
  await page.emulateMedia({ reducedMotion });
  await page.goto(lessonPath(slug));
  const diagram = page.locator('.mermaid-diagram').first();
  await diagram.scrollIntoViewIfNeeded(); // Mermaid renders when the diagram nears the viewport
  await expect(diagram.locator('svg')).toBeVisible();
  return {
    source: (await diagram.getAttribute('data-source')) ?? '',
    viewBox: await diagram.locator('svg').getAttribute('viewBox'),
  };
}

// Mermaid measures each label right after placing it. A transition of any length, even 0.01 ms, makes
// it read the position from before the move, and the diagram comes out many times too large.
for (const { kind, slug } of [
  { kind: 'flowchart', slug: 'tools-and-mcp' },
  { kind: 'sequenceDiagram', slug: 'request-path' },
  { kind: 'stateDiagram-v2', slug: 'agent-loop' },
]) {
  test(`a ${kind} is the same size with and without reduced motion`, async ({ page }) => {
    const usual = await firstDiagram(page, slug, 'no-preference');
    const reduced = await firstDiagram(page, slug, 'reduce');
    expect(usual.source.trim().startsWith(kind)).toBe(true);
    expect(usual.viewBox).toBeTruthy();
    expect(reduced.viewBox).toBe(usual.viewBox);
  });
}

test("reduced motion turns a control's own transition off", async ({ page }) => {
  const duration = () =>
    page
      .getByRole('switch')
      .first()
      .evaluate((el) => getComputedStyle(el).transitionDuration);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  expect(await duration()).toBe('0.12s');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  expect(await duration()).toBe('0s');
});
