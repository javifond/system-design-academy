import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';
import { getCourse } from '../../src/data/curriculum';
import { FOUNDATIONS, lessonPath } from './helpers';

const DIST = fileURLToPath(new URL('../../dist/', import.meta.url));
const SITE = 'https://www.systemdesignacademy.es';

const decode = (text: string): string =>
  text
    .replaceAll('&quot;', '"')
    .replaceAll('&#34;', '"')
    .replaceAll('&#39;', "'")
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&#38;', '&')
    .replaceAll('&amp;', '&');
const all = (html: string, pattern: RegExp): string[] =>
  [...html.matchAll(pattern)].map((match) => decode(match[1] ?? ''));

const pages = readdirSync(DIST, { recursive: true, encoding: 'utf8' })
  .filter((file) => file.endsWith('.html'))
  .map((file) => {
    const html = readFileSync(join(DIST, file), 'utf8');
    return {
      file,
      url: `${SITE}/${file.replace(/(^|\/)index\.html$/, '')}`,
      noindex: html.includes('<meta name="robots" content="noindex"'),
      canonicals: all(html, /<link rel="canonical" href="([^"]*)"/g),
      titles: all(html, /<title>([^<]*)<\/title>/g),
      descriptions: all(html, /<meta name="description" content="([^"]*)"/g),
      images: all(html, /<meta property="og:image" content="([^"]*)"/g),
      data: [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(
        (match) =>
          JSON.parse(match[1] ?? '') as {
            '@graph': ({ '@type': string } & Record<string, unknown>)[];
          },
      ),
    };
  });
const indexable = pages.filter((page) => !page.noindex);

const repeated = (values: string[]): string[] =>
  values.filter((value, i) => values.indexOf(value) !== i);

test('only the offline and not-found pages are kept out of search', () => {
  const hidden = pages.filter((page) => page.noindex);
  expect(hidden.map((page) => page.file).sort()).toEqual(['404.html', 'offline/index.html']);
  expect(hidden.flatMap((page) => page.canonicals)).toEqual([]);
});

test('every page in search names its own address, once', () => {
  expect(indexable.length).toBeGreaterThan(80);
  expect(
    indexable
      .filter(({ url, canonicals }) => canonicals.length !== 1 || canonicals[0] !== url)
      .map(({ file, canonicals }) => ({ file, canonicals })),
  ).toEqual([]);
});

test('every page in search has one title and one description, shared with no other', () => {
  for (const { file, titles, descriptions } of indexable) {
    expect(titles, file).toHaveLength(1);
    expect(descriptions, file).toHaveLength(1);
  }
  expect(repeated(indexable.flatMap((page) => page.titles))).toEqual([]);
  expect(repeated(indexable.flatMap((page) => page.descriptions))).toEqual([]);
});

test('the sitemap lists exactly the pages in search, and robots.txt points to it', () => {
  const listed = all(readFileSync(join(DIST, 'sitemap.xml'), 'utf8'), /<loc>([^<]*)<\/loc>/g);
  expect(listed.toSorted()).toEqual(indexable.map((page) => page.url).toSorted());
  expect(readFileSync(join(DIST, 'robots.txt'), 'utf8')).toContain(`Sitemap: ${SITE}/sitemap.xml`);
});

test('llms.txt links only to pages in search', () => {
  const links = all(readFileSync(join(DIST, 'llms.txt'), 'utf8'), /\]\(([^)]*)\)/g);
  const known = new Set(indexable.map((page) => page.url));
  expect(links.length).toBeGreaterThan(60);
  expect(links.filter((link) => !known.has(link))).toEqual([]);
});

test('every link preview has a picture that exists, 1200 by 630', () => {
  for (const image of new Set(pages.flatMap((page) => page.images))) {
    expect(image.startsWith(`${SITE}/og/`), image).toBe(true);
    const file = join(DIST, image.slice(SITE.length));
    expect(existsSync(file), image).toBe(true);
    const png = readFileSync(file);
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630]);
  }
  expect(pages.filter((page) => page.images.length !== 1).map((page) => page.file)).toEqual([]);
});

test('each kind of page describes itself to search engines', () => {
  const types = (file: string): string[] =>
    pages
      .filter((page) => page.file === file)
      .flatMap((page) => page.data.flatMap((data) => data['@graph'].map((node) => node['@type'])));
  expect(types('index.html')).toEqual(['WebSite', 'Organization']);
  expect(types(`${lessonPath('request-path').slice(1)}/index.html`)).toEqual([
    'Article',
    'BreadcrumbList',
  ]);
  expect(types(`${FOUNDATIONS.slice(1)}/questions/index.html`)).toEqual(['Quiz', 'BreadcrumbList']);
  expect(types(`${FOUNDATIONS.slice(1)}/mock/url-shortener/index.html`)).toEqual([
    'BreadcrumbList',
  ]);
});

test('a first visit can read a lesson from the middle of a course', async ({ page }) => {
  await page.goto(lessonPath('replication-and-sharding'));
  const article = page.locator('article[data-lesson-slug]');
  await expect(
    page
      .getByRole('complementary', { name: 'Curriculum' })
      .locator('[data-lesson-slug="replication-and-sharding"]'),
  ).toHaveAttribute('data-status', 'open');
  await expect(page.locator('[data-lock-overlay]')).toBeHidden();
  await expect(article).not.toHaveAttribute('data-locked');
  expect(await article.evaluate((element) => (element as HTMLElement).inert)).toBe(false);
});

test('the questions page shows every answer, and a lesson leads to its own questions', async ({
  page,
}) => {
  await page.goto(lessonPath('request-path'));
  await page.getByRole('link', { name: /^questions and answers on/ }).click();
  await expect(page).toHaveURL(`${FOUNDATIONS}/questions#request-path`);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Questions and answers');
  await expect(page.locator('.qa-group')).toHaveCount(getCourse('foundations').lessons.length);
  const cards = page.locator('.qa-card');
  expect(await cards.count()).toBeGreaterThan(50);
  await expect(cards.first().locator('.prose')).toBeVisible();
});

test('a design question leads to its timed mock, and back', async ({ page }) => {
  await page.goto(`${FOUNDATIONS}/mock/url-shortener`);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Design a URL shortener');
  await page.getByRole('link', { name: 'Start the timed mock' }).click();
  await expect(page).toHaveURL(`${FOUNDATIONS}/mock#url-shortener`);
  const card = page.locator('[data-mock="url-shortener"]');
  await expect(card).toBeInViewport();
  await card.getByRole('link', { name: /^Read the phases/ }).click();
  await expect(page).toHaveURL(`${FOUNDATIONS}/mock/url-shortener`);
});

test('the home page links to the design questions and to every course’s questions', async ({
  page,
}) => {
  await page.goto('/');
  const popular = page.getByRole('region', { name: 'Popular interview questions' });
  await expect(popular.getByRole('link', { name: /^Design / })).toHaveCount(8);
  await expect(popular.getByRole('link', { name: /^Interview questions on/ })).toHaveCount(7);
});
