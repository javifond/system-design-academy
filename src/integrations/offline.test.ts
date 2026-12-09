import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, test } from 'vitest';
import { writeServiceWorker } from './offline';

const TEMPLATE = fileURLToPath(new URL('../offline/sw.js', import.meta.url));
const made: string[] = [];

/** A tiny built site: the same files every time. */
function fakeDist(): string {
  const dir = mkdtempSync(join(tmpdir(), 'sda-offline-'));
  made.push(dir);
  const files: Record<string, string> = {
    'index.html': '<h1>Home</h1>',
    'offline/index.html': '<h1>You’re offline</h1>',
    'lessons/dns/index.html': '<h1>DNS</h1>',
    '404.html': '<h1>Not found</h1>',
    '_astro/app.js': 'export {};',
  };
  for (const [path, body] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), body);
  }
  return dir;
}

function templateCopy(extra: string): string {
  const dir = mkdtempSync(join(tmpdir(), 'sda-template-'));
  made.push(dir);
  const path = join(dir, 'sw.js');
  writeFileSync(path, readFileSync(TEMPLATE, 'utf8') + extra);
  return path;
}

afterEach(() => {
  for (const dir of made.splice(0)) rmSync(dir, { recursive: true, force: true });
});

describe('writeServiceWorker', () => {
  test('the same build gives the same version, written into the worker', async () => {
    const dist = fakeDist();
    const first = await writeServiceWorker({ dist, base: '/', template: TEMPLATE });
    const again = await writeServiceWorker({ dist: fakeDist(), base: '/', template: TEMPLATE });
    expect(again.version).toBe(first.version);
    expect(readFileSync(join(dist, 'sw.js'), 'utf8')).toContain(`"${first.version}"`);
  });

  test('a change to the rendered worker alone (its base here) never reuses a cache version', async () => {
    // Same files, same template: only what the build renders into the worker differs, as when
    // the inlined normalisePath changes. Reusing the live cache name would let a failed install
    // of this worker delete the cache the live one serves from.
    const root = await writeServiceWorker({ dist: fakeDist(), base: '/', template: TEMPLATE });
    const sub = await writeServiceWorker({ dist: fakeDist(), base: '/sda/', template: TEMPLATE });
    expect(sub.version).not.toBe(root.version);
  });

  test('a change to the worker template alone gives a new version', async () => {
    const before = await writeServiceWorker({ dist: fakeDist(), base: '/', template: TEMPLATE });
    const after = await writeServiceWorker({
      dist: fakeDist(),
      base: '/',
      template: templateCopy('\n// a comment\n'),
    });
    expect(after.version).not.toBe(before.version);
  });

  test('the worker precaches every page and file but the 404 page', async () => {
    const dist = fakeDist();
    const written = await writeServiceWorker({ dist, base: '/', template: TEMPLATE });
    const source = readFileSync(join(dist, 'sw.js'), 'utf8');
    expect(source).toContain('["/","/_astro/app.js","/lessons/dns","/offline"]');
    expect(written.files).toBe(4);
  });
});
