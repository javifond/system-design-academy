import { runInNewContext, Script } from 'node:vm';
import { describe, expect, test } from 'vitest';
import {
  cacheVersion,
  normalisePath,
  precacheList,
  renderServiceWorker,
  SERVICE_WORKER_TOKENS,
} from './offline-manifest';

const DIST = [
  'index.html',
  'lessons/dns/index.html',
  'glossary/index.html',
  'offline/index.html',
  '404.html',
  '_astro/client.DX4TrxbV.js',
  '_astro/client.DX4TrxbV.js.map',
  '_astro/BaseLayout.CNPIL-81.css',
  '_astro/ibm-plex-sans-latin-400-normal.woff2',
  'pagefind/pagefind.js',
  'pagefind/pagefind-entry.json',
  'pagefind/index/en-gb_47d8d91.pf_index',
  'pagefind/wasm.en-gb.pagefind',
  'icons/icon-192.png',
  'manifest.webmanifest',
  'sw.js',
];

describe('precacheList', () => {
  test('lists pages by their clean URL', () => {
    const list = precacheList(DIST, '/');
    expect(list).toContain('/');
    expect(list).toContain('/lessons/dns');
    expect(list).toContain('/glossary');
    expect(list).toContain('/offline');
    expect(list).not.toContain('/index.html');
    expect(list).not.toContain('/lessons/dns/index.html');
  });

  test('leaves out the 404 page: the worker never serves it, and a host may answer it with a 404', () => {
    for (const base of ['/', '/sda/']) {
      const list = precacheList(DIST, base);
      expect(list.some((url) => url.endsWith('404.html'))).toBe(false);
      expect(list).toContain(`${base}offline`);
    }
  });

  test('keeps another non-index HTML file at its own URL', () => {
    expect(precacheList(['guides/print.html', 'lessons/404.html'], '/')).toEqual([
      '/guides/print.html',
      '/lessons/404.html',
    ]);
  });

  test('lists assets, fonts, icons, the web manifest and every Pagefind file', () => {
    const list = precacheList(DIST, '/');
    expect(list).toEqual(
      expect.arrayContaining([
        '/_astro/client.DX4TrxbV.js',
        '/_astro/BaseLayout.CNPIL-81.css',
        '/_astro/ibm-plex-sans-latin-400-normal.woff2',
        '/pagefind/pagefind.js',
        '/pagefind/pagefind-entry.json',
        '/pagefind/index/en-gb_47d8d91.pf_index',
        '/pagefind/wasm.en-gb.pagefind',
        '/icons/icon-192.png',
        '/manifest.webmanifest',
      ]),
    );
  });

  test('leaves out what only crawlers and link previews ask for', () => {
    const forCrawlers = ['robots.txt', 'sitemap.xml', 'llms.txt', 'og/default.png'];
    for (const base of ['/', '/sda/']) {
      expect(precacheList([...DIST, ...forCrawlers], base)).toEqual(precacheList(DIST, base));
    }
    // Only at the root of the build: the same name deeper down is an ordinary file.
    expect(precacheList(['_astro/og/x.png', '_astro/robots.txt'], '/')).toHaveLength(2);
  });

  test('leaves out the service worker itself and source maps', () => {
    const list = precacheList(DIST, '/');
    expect(list).not.toContain('/sw.js');
    expect(list.some((url) => url.endsWith('.map'))).toBe(false);
  });

  test('keeps a file named sw.js below the root', () => {
    expect(precacheList(['_astro/sw.js'], '/')).toEqual(['/_astro/sw.js']);
  });

  test('prefixes every URL with a sub-path base, with or without its trailing slash', () => {
    for (const base of ['/sda/', '/sda']) {
      const list = precacheList(DIST, base);
      expect(list).toContain('/sda/');
      expect(list).toContain('/sda/lessons/dns');
      expect(list).toContain('/sda/_astro/client.DX4TrxbV.js');
      expect(list.every((url) => url.startsWith('/sda/'))).toBe(true);
    }
  });

  test('is sorted and has no duplicates, whatever order the files come in', () => {
    const list = precacheList([...DIST].reverse(), '/');
    expect(list).toEqual([...new Set(list)].sort());
    expect(list).toEqual(precacheList(DIST, '/'));
  });

  test('accepts Windows separators', () => {
    expect(precacheList(['lessons\\dns\\index.html'], '/')).toEqual(['/lessons/dns']);
  });
});

describe('cacheVersion', () => {
  const entries = [
    { path: 'index.html', hash: 'aaa' },
    { path: 'lessons/dns/index.html', hash: 'bbb' },
    { path: '_astro/client.js', hash: 'ccc' },
  ];

  test('is a short hex string', () => {
    expect(cacheVersion(entries)).toMatch(/^[0-9a-f]{12}$/);
  });

  test('does not depend on the order of the entries', () => {
    expect(cacheVersion([...entries].reverse())).toBe(cacheVersion(entries));
  });

  test('changes when any file’s content changes', () => {
    const changed = entries.map((e) => (e.path === '_astro/client.js' ? { ...e, hash: 'ccd' } : e));
    expect(cacheVersion(changed)).not.toBe(cacheVersion(entries));
  });

  test('changes when a file is added, removed or renamed', () => {
    const base = cacheVersion(entries);
    expect(cacheVersion([...entries, { path: 'new/index.html', hash: 'ddd' }])).not.toBe(base);
    expect(cacheVersion(entries.slice(1))).not.toBe(base);
    const renamed = entries.map((e) => (e.path === 'index.html' ? { ...e, path: 'home.html' } : e));
    expect(cacheVersion(renamed)).not.toBe(base);
  });

  test('cannot be fooled by moving characters between path and hash', () => {
    expect(cacheVersion([{ path: 'ab', hash: 'c' }])).not.toBe(
      cacheVersion([{ path: 'a', hash: 'bc' }]),
    );
  });
});

describe('normalisePath', () => {
  test.each([
    ['/lessons/dns', '/lessons/dns'],
    ['/lessons/dns/', '/lessons/dns'],
    ['/lessons/dns/index.html', '/lessons/dns'],
    ['/', '/'],
    ['/index.html', '/'],
    ['//lessons//dns//', '/lessons/dns'],
    ['/404.html', '/404.html'],
    ['/_astro/client.js', '/_astro/client.js'],
  ])('with base /, %s → %s', (pathname, expected) => {
    expect(normalisePath(pathname, '/')).toBe(expected);
  });

  test.each([
    ['/sda', '/sda/'],
    ['/sda/', '/sda/'],
    ['/sda/index.html', '/sda/'],
    ['/sda/lessons/dns', '/sda/lessons/dns'],
    ['/sda/lessons/dns/', '/sda/lessons/dns'],
    ['/sda/lessons/dns/index.html', '/sda/lessons/dns'],
  ])('with base /sda/, %s → %s', (pathname, expected) => {
    expect(normalisePath(pathname, '/sda/')).toBe(expected);
    expect(normalisePath(pathname, '/sda')).toBe(expected);
  });

  test('gives the same key as precacheList for every page', () => {
    for (const base of ['/', '/sda/']) {
      const pages = precacheList(['index.html', 'lessons/dns/index.html'], base);
      for (const url of pages) {
        expect(normalisePath(url, base)).toBe(url);
        expect(normalisePath(`${url.replace(/\/$/, '')}/index.html`, base)).toBe(url);
      }
    }
  });

  test('is self-contained, so the build can inline its source into the worker', () => {
    // A fresh context has none of this module's imports or helpers.
    const call = `(${normalisePath.toString()})('/sda/lessons/dns/index.html', '/sda')`;
    expect(runInNewContext(call)).toBe('/sda/lessons/dns');
  });
});

describe('renderServiceWorker', () => {
  const template = SERVICE_WORKER_TOKENS.map((token, i) => `const v${String(i)} = ${token};`).join(
    '\n',
  );

  test('replaces every token with its value', () => {
    const out = renderServiceWorker(template, {
      version: 'abc123def456',
      base: '/sda',
      precache: ['/sda/', '/sda/lessons/dns'],
      offlineUrl: '/sda/offline',
    });
    for (const token of SERVICE_WORKER_TOKENS) expect(out).not.toContain(token);
    expect(out).toContain('"abc123def456"');
    expect(out).toContain('"/sda/"'); // base gains its trailing slash
    expect(out).toContain('["/sda/","/sda/lessons/dns"]');
    expect(out).toContain('"/sda/offline"');
    expect(() => new Script(out)).not.toThrow(); // compiles
  });

  test('inserts values literally, even when they contain $ patterns', () => {
    const out = renderServiceWorker(template, {
      version: "$&$'",
      base: '/',
      precache: [],
      offlineUrl: '/offline',
    });
    expect(out).toContain(`"$&$'"`);
  });

  test('refuses a template that is missing a token', () => {
    expect(() =>
      renderServiceWorker('const nothing = 1;', {
        version: 'v',
        base: '/',
        precache: [],
        offlineUrl: '/offline',
      }),
    ).toThrow(/token/);
  });
});
