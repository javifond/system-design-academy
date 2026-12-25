import { createHash } from 'node:crypto';

/** The worker's own file, at the root of the build. Never precached: the browser fetches it to check for updates. */
export const SERVICE_WORKER_FILE = 'sw.js';

/**
 * The host's not-found page. Never precached: the worker answers an unknown page offline with the
 * offline page, and a host may answer `/404.html` itself with a 404, which would fail every install.
 */
export const NOT_FOUND_FILE = '404.html';

/**
 * Files at the root of the build that only crawlers and link previews ask for. Never precached:
 * a learner never opens them, online or off.
 */
const CRAWLER_FILES: ReadonlySet<string> = new Set(['robots.txt', 'sitemap.xml', 'llms.txt']);
const SOCIAL_CARDS = 'og/';

/** Placeholders in `src/offline/sw.js`, replaced at build. */
export const SERVICE_WORKER_TOKENS = [
  '__SDA_VERSION__',
  '__SDA_BASE__',
  '__SDA_PRECACHE__',
  '__SDA_OFFLINE_URL__',
  '__SDA_NORMALISE_PATH__',
] as const;

/** `/sda` and `sda/` become `/sda/`; `/` stays `/`. */
export function withSlashes(base: string): string {
  return `/${base}/`.replace(/\/{2,}/g, '/');
}

/**
 * Every built file as the URL the worker caches it under, base-prefixed and sorted. A page's
 * `index.html` is listed at its clean URL (`/lessons/dns`, and `/` for the home page), the URL the
 * site links to; other files keep their own path. The worker itself, source maps and what only crawlers
 * read are left out.
 */
export function precacheList(files: readonly string[], base: string): string[] {
  const prefix = withSlashes(base);
  const urls = new Set<string>();
  for (const raw of files) {
    const file = raw.replaceAll('\\', '/').replace(/^\/+/, '');
    if (file === SERVICE_WORKER_FILE || file === NOT_FOUND_FILE || file.endsWith('.map')) continue;
    if (CRAWLER_FILES.has(file) || file.startsWith(SOCIAL_CARDS)) continue;
    if (file === 'index.html') urls.add(prefix);
    else if (file.endsWith('/index.html')) urls.add(prefix + file.slice(0, -'/index.html'.length));
    else urls.add(prefix + file);
  }
  return [...urls].sort();
}

/** A short hash of every file's path and content hash: any added, removed, renamed or changed file changes it. */
export function cacheVersion(entries: readonly { path: string; hash: string }[]): string {
  const lines = entries
    .map(({ path, hash }) => JSON.stringify([path, hash]))
    .sort()
    .join('\n');
  return createHash('sha256').update(lines).digest('hex').slice(0, 12);
}

/**
 * Maps `/x`, `/x/` and `/x/index.html` (and the base with or without its slash) to the one key
 * the worker caches a page under. The build inlines this function's source into the worker, so it
 * must not call anything outside itself.
 */
export function normalisePath(pathname: string, base: string): string {
  const root = `/${base}/`.replace(/\/{2,}/g, '/');
  let path = pathname.replace(/\/{2,}/g, '/');
  if (path.endsWith('/index.html')) path = path.slice(0, -'index.html'.length);
  if (`${path}/` === root) return root;
  if (path !== root && path.endsWith('/')) path = path.slice(0, -1);
  return path;
}

export interface ServiceWorkerValues {
  version: string;
  base: string;
  precache: readonly string[];
  offlineUrl: string;
}

/** Fills the worker template's tokens. Values are inserted as JSON literals; `normalisePath` as source. */
export function renderServiceWorker(template: string, values: ServiceWorkerValues): string {
  const replacements: Record<(typeof SERVICE_WORKER_TOKENS)[number], string> = {
    __SDA_VERSION__: JSON.stringify(values.version),
    __SDA_BASE__: JSON.stringify(withSlashes(values.base)),
    __SDA_PRECACHE__: JSON.stringify(values.precache),
    __SDA_OFFLINE_URL__: JSON.stringify(values.offlineUrl),
    __SDA_NORMALISE_PATH__: normalisePath.toString(),
  };
  let out = template;
  for (const token of SERVICE_WORKER_TOKENS) {
    if (!out.includes(token))
      throw new Error(`Service worker template is missing the ${token} token.`);
    // A replacer function, so `$&` and friends in a value are inserted literally.
    out = out.replaceAll(token, () => replacements[token]);
  }
  return out;
}

/**
 * Renders the worker with its cache version: a hash of every built file and of the rendered
 * worker itself with the version left blank (template, base, precache list and the inlined
 * `normalisePath`). So any change to the worker gets a new cache name, and its install can never
 * write into, or on failure delete, the cache the live worker serves from.
 */
export function versionedServiceWorker(
  template: string,
  values: Omit<ServiceWorkerValues, 'version'>,
  files: readonly { path: string; hash: string }[],
): { version: string; source: string } {
  const unversioned = renderServiceWorker(template, { ...values, version: '' });
  const hash = createHash('sha256').update(unversioned).digest('hex');
  const version = cacheVersion([...files, { path: SERVICE_WORKER_FILE, hash }]);
  return { version, source: renderServiceWorker(template, { ...values, version }) };
}
