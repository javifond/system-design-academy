// Offline service worker. This is a template: src/integrations/offline.ts fills the __SDA_*__
// tokens at build and writes the result to dist/sw.js. It never runs in `astro dev`.
//
// - install: saves every built file into `sda-<version>`, all or nothing, and fails unless the
//   cache still exists and holds every file at the end (another version's activation may have
//   deleted it half-way).
// - activate: only when the learner accepts the update (SKIP_WAITING) or no page is open. If its
//   cache is not complete, saves everything again first; only a complete cache lets it delete the
//   other `sda-` caches. Then takes control of open pages.
// - fetch: same-origin GET only. Pages come from the cache by their normalised path, else the
//   network, else the offline page. Other files come from the cache, else the network (and are
//   added to it). If this version's cache is missing (it could not be completed, so older ones
//   were kept, or the page removed the worker), lookups use whatever `sda-` cache remains, and
//   nothing recreates it.
// - message: SKIP_WAITING takes over; GET_VERSION answers `{ version }` on the given port.

const VERSION = __SDA_VERSION__;
const BASE = __SDA_BASE__;
const PRECACHE = __SDA_PRECACHE__;
const OFFLINE_URL = __SDA_OFFLINE_URL__;
const normalisePath = __SDA_NORMALISE_PATH__;

const CACHE = `sda-${VERSION}`;

/** A followed redirect cannot answer a navigation, so keep only the body and headers. */
async function withoutRedirect(response) {
  if (!response.redirected) return response;
  return new Response(await response.blob(), {
    status: response.status,
    statusText: response.statusText,
    headers: response.headers,
  });
}

/** Whether `sda-<version>` exists and holds every precache URL. */
async function isComplete() {
  if (!(await caches.has(CACHE))) return false;
  const cache = await caches.open(CACHE);
  const saved = new Set((await cache.keys()).map((request) => request.url));
  return PRECACHE.every((url) => saved.has(new Request(url).url));
}

async function precache() {
  const cache = await caches.open(CACHE);
  try {
    await Promise.all(
      PRECACHE.map(async (url) => {
        // Revalidate with the server rather than trust the HTTP cache.
        const response = await fetch(new Request(url, { cache: 'no-cache' }));
        if (!response.ok) throw new Error(`Could not save ${url} (${String(response.status)})`);
        await cache.put(url, await withoutRedirect(response));
      }),
    );
    // Writes into a cache that another version deleted meanwhile succeed, but are lost.
    if (!(await isComplete())) throw new Error(`${CACHE} was deleted or is incomplete`);
  } catch (error) {
    // All or nothing: a half-filled cache is never used, and the next visit starts again.
    await caches.delete(CACHE);
    throw error;
  }
}

/** Activation: complete this version's cache first; only then delete the older ones. */
async function takeOver() {
  let complete = await isComplete();
  if (!complete) {
    try {
      await precache();
      complete = true;
    } catch {
      // Offline, say: keep the older caches, which still answer what this one lacks.
    }
  }
  if (complete) await removeOldCaches();
  await self.clients.claim();
}

/**
 * This version's saved copy. Without this version's cache (it could not be completed, or the page
 * removed the worker), any older `sda-` cache still kept. Never creates a cache.
 */
async function saved(key, options) {
  if (await caches.has(CACHE)) return caches.match(key, { ...options, cacheName: CACHE });
  for (const name of await caches.keys()) {
    if (!name.startsWith('sda-')) continue;
    const copy = await caches.match(key, { ...options, cacheName: name });
    if (copy) return copy;
  }
  return undefined;
}

/** Adds a file fetched later to this version's cache, but never brings back a deleted one. */
async function keep(request, response) {
  if (!(await caches.has(CACHE))) return;
  const cache = await caches.open(CACHE);
  await cache.put(request, response);
}

async function removeOldCaches() {
  const names = await caches.keys();
  await Promise.all(
    names
      .filter((name) => name.startsWith('sda-') && name !== CACHE)
      .map((name) => caches.delete(name)),
  );
}

async function page(request, url) {
  const copy = await saved(normalisePath(url.pathname, BASE));
  if (copy) return copy;
  try {
    return await fetch(request);
  } catch {
    return (await saved(OFFLINE_URL)) ?? Response.error();
  }
}

async function file(event, request) {
  // Pagefind adds a cache-busting query string; saved files are keyed by path alone.
  const copy = await saved(request, { ignoreSearch: true });
  if (copy) return copy;
  const response = await fetch(request);
  if (response.status === 200 && response.type === 'basic') {
    event.waitUntil(keep(request, response.clone()));
  }
  return response;
}

self.addEventListener('install', (event) => {
  event.waitUntil(precache());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(takeOver());
});

self.addEventListener('message', (event) => {
  const type = event.data && event.data.type;
  if (type === 'SKIP_WAITING') void self.skipWaiting();
  // The update prompt asks, so "Later" holds for this version only.
  else if (type === 'GET_VERSION' && event.ports && event.ports[0]) {
    event.ports[0].postMessage({ version: VERSION });
  }
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (!`${url.pathname}/`.startsWith(BASE)) return;
  event.respondWith(request.mode === 'navigate' ? page(request, url) : file(event, request));
});
