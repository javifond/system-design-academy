import { expect, test } from 'vitest';
import { canonicalUrl, pageTitle, SITE_NAME, TITLE_LIMIT } from './seo';

const SITE = new URL('https://www.example.com');

test('a page has one address, whichever shape it was asked for in', () => {
  for (const path of ['/glossary', '/glossary/', '/glossary/index.html', '//glossary/']) {
    expect(canonicalUrl(path, SITE)).toBe('https://www.example.com/glossary');
  }
});

test('the home page keeps its slash', () => {
  expect(canonicalUrl('/', SITE)).toBe('https://www.example.com/');
  expect(canonicalUrl('/index.html', SITE)).toBe('https://www.example.com/');
});

test('the address follows a sub-path base', () => {
  expect(canonicalUrl('/sda/', SITE, '/sda/')).toBe('https://www.example.com/sda/');
  expect(canonicalUrl('/sda/glossary/', SITE, '/sda')).toBe('https://www.example.com/sda/glossary');
});

test('without a site there is no address to give, so the build stops', () => {
  expect(() => canonicalUrl('/', undefined)).toThrow(/`site`/);
});

test('a short title carries the site’s name, and a long one is not pushed past the limit', () => {
  expect(pageTitle('Glossary')).toBe(`Glossary | ${SITE_NAME}`);
  const long = 'x'.repeat(TITLE_LIMIT - 5);
  expect(pageTitle(long)).toBe(long);
  const exact = 'x'.repeat(TITLE_LIMIT - ` | ${SITE_NAME}`.length);
  expect(pageTitle(exact)).toHaveLength(TITLE_LIMIT);
});

test('the site’s name is not repeated', () => {
  expect(pageTitle(SITE_NAME)).toBe(SITE_NAME);
});
