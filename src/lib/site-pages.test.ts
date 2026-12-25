import { expect, test } from 'vitest';
import { indexablePages, llmsText, robotsText, sitemapXml } from './site-pages';

test('every kind of page that belongs in search is listed once', () => {
  const pages = indexablePages();
  expect(new Set(pages).size).toBe(pages.length);
  for (const path of [
    '/',
    '/glossary',
    '/flashcards',
    '/courses/foundations',
    '/courses/foundations/plan',
    '/courses/foundations/cheatsheet',
    '/courses/foundations/questions',
    '/courses/foundations/mock',
    '/courses/foundations/mock/url-shortener',
    '/courses/foundations/lessons/request-path',
  ]) {
    expect(pages).toContain(path);
  }
});

test('pages that are not for search, or do not exist, are left out', () => {
  const pages = indexablePages();
  expect(pages).not.toContain('/offline');
  expect(pages).not.toContain('/404');
  // A course without mock interviews has no page for them.
  expect(pages).not.toContain('/courses/observability/mock');
});

test('the sitemap escapes its addresses', () => {
  const xml = sitemapXml(['https://e.com/', 'https://e.com/a?b=1&c=2']);
  expect(xml).toMatch(/^<\?xml version="1\.0" encoding="UTF-8"\?>/);
  expect(xml).toContain('<loc>https://e.com/a?b=1&amp;c=2</loc>');
});

test('robots.txt lets every crawler in and gives the sitemap in full', () => {
  expect(robotsText('https://e.com/sitemap.xml')).toBe(
    'User-agent: *\nAllow: /\n\nSitemap: https://e.com/sitemap.xml\n',
  );
});

test('llms.txt has one title, a summary, and a section of links for each part', () => {
  const text = llmsText({
    name: 'Site',
    summary: 'A summary.',
    sections: [
      {
        title: 'One',
        summary: 'About one.',
        links: [{ name: 'L [1]', url: 'https://e.com/l', note: 'n' }],
      },
    ],
  });
  expect(text).toBe(
    '# Site\n\n> A summary.\n\n## One\n\nAbout one.\n\n- [L \\[1\\]](https://e.com/l): n\n',
  );
});
