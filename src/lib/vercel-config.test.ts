import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';

interface HeaderRule {
  source: string;
  headers: { key: string; value: string }[];
}
interface VercelConfig {
  framework?: string;
  buildCommand?: string;
  outputDirectory?: string;
  trailingSlash?: boolean;
  cleanUrls?: boolean;
  headers?: HeaderRule[];
}

const config = JSON.parse(
  readFileSync(new URL('../../vercel.json', import.meta.url), 'utf8'),
) as VercelConfig;

function header(source: string, key: string): string | undefined {
  const rule = config.headers?.find((r) => r.source === source);
  return rule?.headers.find((h) => h.key.toLowerCase() === key.toLowerCase())?.value;
}

describe('vercel.json', () => {
  test('builds the static Astro site with pnpm into dist', () => {
    expect(config.framework).toBe('astro');
    expect(config.buildCommand).toBe('pnpm build');
    expect(config.outputDirectory).toBe('dist');
  });

  test('the worker and the web manifest are revalidated on every request', () => {
    expect(header('/sw.js', 'Cache-Control')).toBe('public, max-age=0, must-revalidate');
    expect(header('/manifest.webmanifest', 'Cache-Control')).toBe(
      'public, max-age=0, must-revalidate',
    );
    expect(header('/manifest.webmanifest', 'Content-Type')).toBe('application/manifest+json');
  });

  test('hashed build assets are cached for a year', () => {
    expect(header('/_astro/(.*)', 'Cache-Control')).toBe('public, max-age=31536000, immutable');
  });

  test('only hashed assets get a long cache, never HTML or other paths', () => {
    for (const rule of config.headers ?? []) {
      const cache = rule.headers.find((h) => h.key.toLowerCase() === 'cache-control')?.value;
      const maxAge = Number(/max-age=(\d+)/.exec(cache ?? '')?.[1] ?? 0);
      if (maxAge > 0) expect(rule.source).toBe('/_astro/(.*)');
    }
  });

  test('serves /x and /x/ alike, the URL shapes the worker normalises', () => {
    // trailingSlash unset: no redirect either way. cleanUrls off: /404.html stays a file.
    expect(config.trailingSlash).toBeUndefined();
    expect(config.cleanUrls).not.toBe(true);
  });
});

describe('README', () => {
  const readme = readFileSync(new URL('../../README.md', import.meta.url), 'utf8');
  /** The text under a `## heading`, up to the next one. */
  function section(heading: string): string {
    const start = readme.indexOf(`## ${heading}\n`);
    if (start < 0) throw new Error(`README has no "${heading}" section`);
    const next = readme.indexOf('\n## ', start + 3);
    return readme.slice(start, next < 0 ? undefined : next);
  }

  test('promises a root deploy only, and says what a sub-path on Vercel would need', () => {
    const deploy = section('Deploy');
    expect(deploy).toMatch(/domain root/);
    // `base` alone does not move the files, and the header sources are root-only.
    expect(deploy).toMatch(/`base` alone/);
    for (const rule of config.headers ?? []) {
      expect(deploy).toContain(`\`${rule.source.replace('(.*)', '')}`);
    }
  });

  test('says how to clear a stale worker on localhost, and how to opt in there', () => {
    const develop = section('Develop');
    expect(develop).toMatch(/DevTools/);
    expect(develop).toMatch(/Unregister/);
    expect(develop).toMatch(/Clear site data/);
    expect(develop).toContain("localStorage.setItem('sda:offline-localhost', 'on')");
  });
});
