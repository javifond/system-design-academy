import { afterEach, expect, test, vi } from 'vitest';
import { href } from './url';

afterEach(() => {
  vi.unstubAllEnvs();
});

test('href keeps root-relative paths when base is /', () => {
  vi.stubEnv('BASE_URL', '/');
  expect(href('/glossary')).toBe('/glossary');
  expect(href('/')).toBe('/');
});

test('href prefixes a sub-path base and collapses duplicate slashes', () => {
  vi.stubEnv('BASE_URL', '/sda/');
  expect(href('/glossary')).toBe('/sda/glossary');
  expect(href('lessons/dns')).toBe('/sda/lessons/dns');
  expect(href('/')).toBe('/sda/');
});
