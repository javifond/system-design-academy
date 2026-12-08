// Offline service worker. This is a template: src/integrations/offline.ts fills the __SDA_*__
// tokens at build and writes the result to dist/sw.js. It never runs in `astro dev`.
//
// - install: saves every built file into `sda-<version>`, all or nothing.
// - activate: only when the learner accepts the update (SKIP_WAITING) or no page is open; deletes
//   every other `sda-` cache, then takes control of open pages.
// - fetch: same-origin GET only. Pages come from the cache by their normalised path, else the
//   network, else the offline page. Other files come from the cache, else the network.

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
  } catch (error) {
    // All or nothing: a half-filled cache is never used, and the next visit starts again.
    await caches.delete(CACHE);
    throw error;
  }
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
  const cache = await caches.open(CACHE);
  const saved = await cache.match(normalisePath(url.pathname, BASE));
  if (saved) return saved;
  try {
    return await fetch(request);
  } catch {
    return (await cache.match(OFFLINE_URL)) ?? Response.error();
  }
}

async function file(event, request) {
  const cache = await caches.open(CACHE);
  // Pagefind adds a cache-busting query string; saved files are keyed by path alone.
  const saved = await cache.match(request, { ignoreSearch: true });
  if (saved) return saved;
  const response = await fetch(request);
  if (response.status === 200 && response.type === 'basic') {
    event.waitUntil(cache.put(request, response.clone()));
  }
  return response;
}

self.addEventListener('install', (event) => {
  event.waitUntil(precache());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(removeOldCaches().then(() => self.clients.claim()));
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') void self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (!`${url.pathname}/`.startsWith(BASE)) return;
  event.respondWith(request.mode === 'navigate' ? page(request, url) : file(event, request));
});
