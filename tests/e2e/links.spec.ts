import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';

const DIST = fileURLToPath(new URL('../../dist/', import.meta.url));
const pages = readdirSync(DIST, { recursive: true, encoding: 'utf8' })
  .filter((file) => file.endsWith('.html'))
  .map((file) => ({ file, html: readFileSync(join(DIST, file), 'utf8') }));

const exists = (path: string): boolean =>
  [path, join(path, 'index.html')].some(
    (file) => /\.\w+$/.test(file) && existsSync(join(DIST, file)),
  );

test('every internal link in the built site leads to a page or file that exists', () => {
  expect(pages.length).toBeGreaterThan(20);
  const dead = pages.flatMap(({ file, html }) =>
    [...html.matchAll(/\shref="(\/[^"#?]*)/g)]
      .map((match) => match[1] ?? '')
      .filter((path) => !exists(path))
      .map((path) => `${file} → ${path}`),
  );
  expect(dead).toEqual([]);
});

test('no page, island props included, mentions an address from before courses had their own', () => {
  // Island props are HTML-escaped JSON, so a path there starts after `&quot;`.
  const old = /(?:"|&quot;)\/(?:lessons|plan|mock|cheatsheet)(?:\/|"|&quot;|#)/;
  expect(pages.filter(({ html }) => old.test(html)).map(({ file }) => file)).toEqual([]);
});
