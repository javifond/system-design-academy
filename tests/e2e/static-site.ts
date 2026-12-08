import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  statSync,
} from 'node:fs';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const DIST = fileURLToPath(new URL('../../dist/', import.meta.url));

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.webmanifest': 'application/manifest+json',
  '.wasm': 'application/wasm',
};

export interface StaticSite {
  /** Origin, without a trailing slash. */
  url: string;
  /** The copy of `dist/` being served; edit it to simulate a new deploy. */
  dir: string;
  /** Paths that answer 500, to break an install half-way. */
  fail: Set<string>;
  /** Requests served per path. */
  hits: Map<string, number>;
  /** Stop answering, as if the network went away. */
  stop: () => Promise<void>;
  /** Stop and delete the copy. */
  dispose: () => Promise<void>;
}

function resolveFile(root: string, pathname: string): string | undefined {
  const target = resolve(root, `.${decodeURIComponent(pathname)}`);
  if (target !== root && !target.startsWith(root + sep)) return undefined;
  const candidates = pathname.endsWith('/')
    ? [join(target, 'index.html')]
    : [target, join(target, 'index.html')];
  return candidates.find((file) => existsSync(file) && statSync(file).isFile());
}

/**
 * Serves a private copy of the built site the way Vercel does by default: `/x`, `/x/` and
 * `/x/index.html` all answer with the page, no redirects; unknown paths get `404.html` with a 404.
 * Each test gets its own copy and origin, so service workers and caches never leak between tests,
 * and a test can change files without disturbing the shared preview server.
 */
export async function serveCopyOfDist(): Promise<StaticSite> {
  const parent = join(process.env['TMPDIR'] ?? tmpdir(), 'polish');
  mkdirSync(parent, { recursive: true });
  const dir = mkdtempSync(join(parent, 'site-'));
  cpSync(DIST, dir, { recursive: true });
  const fail = new Set<string>();
  const hits = new Map<string, number>();

  const server = createServer((req, res) => {
    const { pathname } = new URL(req.url ?? '/', 'http://localhost');
    hits.set(pathname, (hits.get(pathname) ?? 0) + 1);
    if (fail.has(pathname)) {
      res.writeHead(500).end('Simulated failure');
      return;
    }
    const file = resolveFile(dir, pathname);
    const status = file ? 200 : 404;
    const body = readFileSync(file ?? join(dir, '404.html'));
    res.writeHead(status, {
      'Content-Type': TYPES[extname(file ?? '.html')] ?? 'application/octet-stream',
      'Cache-Control': pathname.startsWith('/_astro/')
        ? 'public, max-age=31536000, immutable'
        : 'public, max-age=0, must-revalidate',
    });
    res.end(req.method === 'HEAD' ? undefined : body);
  });
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  const { port } = server.address() as AddressInfo;

  let stopped = false;
  async function stop(): Promise<void> {
    if (stopped) return;
    stopped = true;
    server.closeAllConnections();
    await new Promise<void>((done) => {
      server.close(() => {
        done();
      });
    });
  }

  return {
    url: `http://127.0.0.1:${String(port)}`,
    dir,
    fail,
    hits,
    stop,
    dispose: async () => {
      await stop();
      rmSync(dir, { recursive: true, force: true });
    },
  };
}
