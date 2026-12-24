import { expect, test as base, type Page } from '@playwright/test';
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { lessonBySlug } from '../../src/data/curriculum';
import { listFiles, writeServiceWorker } from '../../src/integrations/offline';
import { precacheList } from '../../src/lib/offline-manifest';
import { FOUNDATIONS, L1, lessonPath, submittedState } from './helpers';
import { serveCopyOfDist, type StaticSite } from './static-site';

/** A production build keeps no worker on 127.0.0.1 or localhost unless this flag is set. */
const LOCAL_OPT_IN = 'sda:offline-localhost';

// Each test serves its own copy of dist/ (see static-site.ts): service workers and caches are
// per origin, and the update tests change files as a new deploy would. Every page opts in to the
// worker on 127.0.0.1 before its scripts run, unless a test turns `localOptIn` off.
const test = base.extend<{ site: StaticSite; localOptIn: boolean }>({
  localOptIn: [true, { option: true }],
  site: async ({}, use) => {
    const site = await serveCopyOfDist();
    await use(site);
    await site.dispose();
  },
  page: async ({ page, localOptIn }, use) => {
    if (localOptIn) {
      await page.addInitScript((key) => {
        localStorage.setItem(key, 'on');
      }, LOCAL_OPT_IN);
    }
    await use(page);
  },
});

test.use({ serviceWorkers: 'allow' });

const TEMPLATE = fileURLToPath(new URL('../../src/offline/sw.js', import.meta.url));
const PROMPT_TEXT = 'A new version of the course is ready.';

function title(slug: string): string {
  const lesson = lessonBySlug(slug);
  if (!lesson) throw new Error(`No lesson ${slug}`);
  return lesson.title;
}

/** Waits until the worker has saved the site and controls the page. */
async function waitUntilSaved(page: Page): Promise<void> {
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null, undefined, {
    timeout: 30_000,
  });
}

async function savedFiles(page: Page): Promise<{ names: string[]; urls: string[] }> {
  return page.evaluate(async () => {
    const names = (await caches.keys()).filter((name) => name.startsWith('sda-'));
    const [only] = names;
    const requests = names.length === 1 && only ? await (await caches.open(only)).keys() : [];
    return { names, urls: requests.map((r) => new URL(r.url).pathname).sort() };
  });
}

function expectedFiles(site: StaticSite): string[] {
  return precacheList(listFiles(site.dir), '/');
}

/** Changes the served copy and regenerates its worker, as `astro build` would on a new deploy. */
async function deploy(site: StaticSite, change: (dir: string) => void): Promise<void> {
  change(site.dir);
  await writeServiceWorker({ dist: site.dir, base: '/', template: TEMPLATE });
}

function prompt(page: Page) {
  return page.getByRole('status').filter({ hasText: PROMPT_TEXT });
}

test('the first visit saves every built file and nothing else', async ({ page, site }) => {
  await page.goto(`${site.url}/`);
  await waitUntilSaved(page);
  const saved = await savedFiles(page);
  expect(saved.names).toHaveLength(1);
  expect(saved.urls).toEqual(expectedFiles(site));
  // The first install has nothing to replace, so no prompt.
  await expect(prompt(page)).toBeHidden();
});

test('offline, unvisited pages open in every URL shape; search, a widget, flashcards and mock work', async ({
  page,
  context,
  site,
}) => {
  await page.goto(`${site.url}/`);
  await page.evaluate(
    (json) => {
      localStorage.setItem('sda:v1', json);
    },
    JSON.stringify(submittedState([], { settings: { skipLock: true, theme: 'system' } })),
  );
  await waitUntilSaved(page);

  await context.setOffline(true);
  await site.stop();

  const shapes: [path: string, slug: string][] = [
    [lessonPath(L1), L1],
    [`${lessonPath(L1)}/`, L1],
    [`${lessonPath(L1)}/index.html`, L1],
    [`${lessonPath(L1)}?from=offline#sources`, L1],
  ];
  for (const [path, slug] of shapes) {
    await page.goto(`${site.url}${path}`);
    await expect(page.locator('main h1').first()).toHaveText(title(slug));
  }

  await page.waitForFunction(() => document.querySelector('[data-search-ready]') !== null);
  await page.keyboard.press('Control+K');
  const dialog = page.getByRole('dialog', { name: 'Search' });
  await dialog.getByRole('combobox', { name: 'Search lessons and glossary' }).fill('DNS');
  await expect(dialog.getByRole('option').first()).toBeVisible();
  await page.keyboard.press('Escape');

  await page.goto(`${site.url}${lessonPath(L1)}`);
  const widget = page.locator('figure.lc');
  await widget.scrollIntoViewIfNeeded();
  await expect(page.locator('astro-island', { has: widget })).not.toHaveAttribute('ssr', /.*/);
  await widget.getByRole('button', { name: 'Next step' }).click();
  await expect(widget.getByRole('button', { name: 'Previous step' })).toBeEnabled();

  await page.goto(`${site.url}/flashcards`);
  await expect(page.getByRole('heading', { level: 1, name: 'Flashcards' })).toBeVisible();
  await page.goto(`${site.url}${FOUNDATIONS}/mock`);
  await expect(page.locator('main h1').first()).toBeVisible();
  await expect(page.locator('[data-mock]').first()).toBeVisible();
});

test('offline, a page that was never saved shows the offline page', async ({
  page,
  context,
  site,
}) => {
  await page.goto(`${site.url}/`);
  await waitUntilSaved(page);
  await context.setOffline(true);
  await site.stop();

  await page.goto(`${site.url}${FOUNDATIONS}/lessons/not-a-lesson`);
  await expect(page.getByRole('heading', { level: 1, name: 'You’re offline' })).toBeVisible();
  await page.getByRole('link', { name: 'Back to the home page' }).click();
  await expect(
    page.getByRole('heading', { level: 1, name: 'System Design Academy' }),
  ).toBeVisible();
});

test('a new deploy prompts once; Reload to update serves it and deletes the old cache', async ({
  page,
  site,
}) => {
  await page.goto(`${site.url}/`);
  await waitUntilSaved(page);
  const before = await savedFiles(page);

  await deploy(site, (dir) => {
    const lesson = join(dir, `${lessonPath(L1).slice(1)}/index.html`);
    const html = readFileSync(lesson, 'utf8');
    writeFileSync(
      lesson,
      html.replace('</main>', '<p id="deploy-marker">Deployed again</p></main>'),
    );
    rmSync(join(dir, FOUNDATIONS, 'mock'), { recursive: true });
    writeFileSync(join(dir, '_astro/added.js'), 'export {};\n');
  });

  await page.goto(`${site.url}${lessonPath(L1)}`);
  await expect(prompt(page)).toBeVisible({ timeout: 30_000 });
  await expect(prompt(page)).toHaveCount(1);
  // Until the learner says so, the saved version keeps serving.
  await expect(page.locator('#deploy-marker')).toHaveCount(0);

  await page.getByRole('button', { name: 'Reload to update' }).click();
  await expect(page.locator('#deploy-marker')).toBeVisible();
  await expect(prompt(page)).toBeHidden();

  const after = await savedFiles(page);
  expect(after.names).toHaveLength(1);
  expect(after.names[0]).not.toBe(before.names[0]);
  expect(after.urls).toEqual(expectedFiles(site));
  expect(after.urls).toContain('/_astro/added.js');
  expect(after.urls).not.toContain(`${FOUNDATIONS}/mock`);
});

test('Later hides the prompt for the rest of the visit and leaves focus in the page', async ({
  page,
  site,
}) => {
  await page.goto(`${site.url}/`);
  await waitUntilSaved(page);
  await deploy(site, (dir) => {
    writeFileSync(join(dir, '_astro/added.js'), 'export {};\n');
  });

  await page.goto(`${site.url}/glossary`);
  await expect(prompt(page)).toBeVisible({ timeout: 30_000 });
  const later = page.getByRole('button', { name: 'Later' });
  await later.focus();
  await page.keyboard.press('Enter');
  await expect(prompt(page)).toBeHidden();
  await expect(later).toBeHidden();
  expect(await page.evaluate(() => document.activeElement?.id)).toBe('main');

  await page.goto(`${site.url}${FOUNDATIONS}/cheatsheet`);
  await expect
    .poll(() =>
      page.evaluate(async () =>
        Boolean((await navigator.serviceWorker.getRegistration())?.waiting),
      ),
    )
    .toBe(true);
  await page.waitForTimeout(300);
  await expect(page.getByRole('button', { name: 'Reload to update' })).toBeHidden();
});

test('Later holds for that version only: a newer deploy prompts again', async ({ page, site }) => {
  await page.goto(`${site.url}/`);
  await waitUntilSaved(page);
  await deploy(site, (dir) => {
    writeFileSync(join(dir, '_astro/added.js'), 'export {};\n');
  });
  await page.goto(`${site.url}/glossary`);
  await expect(prompt(page)).toBeVisible({ timeout: 30_000 });
  await page.getByRole('button', { name: 'Later' }).click();
  await expect(prompt(page)).toBeHidden();

  await deploy(site, (dir) => {
    writeFileSync(join(dir, '_astro/added-again.js'), 'export {};\n');
  });
  await page.goto(`${site.url}${FOUNDATIONS}/cheatsheet`);
  await expect(prompt(page)).toBeVisible({ timeout: 30_000 });
});

test('an update accepted in another tab asks this one to reload, even after Later', async ({
  page,
  context,
  site,
}) => {
  await page.goto(`${site.url}/`);
  await waitUntilSaved(page);
  await deploy(site, (dir) => {
    writeFileSync(join(dir, '_astro/added.js'), 'export {};\n');
  });
  await page.goto(`${site.url}/glossary`);
  await expect(prompt(page)).toBeVisible({ timeout: 30_000 });
  await page.getByRole('button', { name: 'Later' }).click();

  const other = await context.newPage();
  await other.goto(`${site.url}${FOUNDATIONS}/cheatsheet`);
  await expect(prompt(other)).toBeVisible({ timeout: 30_000 });
  await other.getByRole('button', { name: 'Reload to update' }).click();

  const elsewhere = page
    .getByRole('status')
    .filter({ hasText: 'The course was updated in another tab. Reload to continue.' });
  await expect(elsewhere).toBeVisible();
  await page.getByRole('button', { name: 'Reload', exact: true }).click();
  await expect(elsewhere).toBeHidden();
  await expect(page.getByRole('heading', { level: 1, name: 'Glossary' })).toBeVisible();
});

test.describe('on 127.0.0.1 without the opt-in', () => {
  test.use({ localOptIn: false });

  test('a production page removes the worker and its caches, and registers none', async ({
    page,
    site,
  }) => {
    // A developer opted in once (as `pnpm preview` used to register the worker on localhost)...
    await page.goto(`${site.url}/`);
    await page.evaluate((key) => {
      localStorage.setItem(key, 'on');
    }, LOCAL_OPT_IN);
    await page.reload();
    await waitUntilSaved(page);

    // ...then turned it off: the saved page itself cleans up, so `pnpm dev` is not served from it.
    await page.evaluate((key) => {
      localStorage.removeItem(key);
    }, LOCAL_OPT_IN);
    await page.reload();
    const state = () =>
      page.evaluate(async () => ({
        registrations: (await navigator.serviceWorker.getRegistrations()).length,
        caches: (await caches.keys()).filter((name) => name.startsWith('sda-')).length,
      }));
    await expect.poll(state).toEqual({ registrations: 0, caches: 0 });

    await page.reload();
    await page.waitForTimeout(500);
    expect(await state()).toEqual({ registrations: 0, caches: 0 });
    expect(await page.evaluate(() => navigator.serviceWorker.controller)).toBeNull();
  });
});

test('an install that fails half-way keeps nothing, and the next visit installs in full', async ({
  page,
  site,
}) => {
  // A Mermaid chunk: only the worker fetches it, so the page itself still loads.
  const chunk = listFiles(site.dir).find((file) => /^_astro\/ganttDiagram-.*\.js$/.test(file));
  if (!chunk) throw new Error('No Mermaid chunk found in dist/_astro');
  const victim = `/${chunk}`;
  site.fail.add(victim);

  await page.goto(`${site.url}/`);
  await expect.poll(() => site.hits.get(victim) ?? 0).toBeGreaterThan(0);
  await expect
    .poll(() =>
      page.evaluate(async () => {
        const registration = await navigator.serviceWorker.getRegistration();
        const names = (await caches.keys()).filter((name) => name.startsWith('sda-'));
        return { installing: Boolean(registration?.installing), caches: names.length };
      }),
    )
    .toEqual({ installing: false, caches: 0 });
  expect(await page.evaluate(() => navigator.serviceWorker.controller)).toBeNull();

  site.fail.clear();
  await page.reload();
  await waitUntilSaved(page);
  expect((await savedFiles(page)).urls).toEqual(expectedFiles(site));
});
