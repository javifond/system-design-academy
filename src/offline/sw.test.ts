import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { describe, expect, test, vi } from 'vitest';
import { renderServiceWorker } from '../lib/offline-manifest';

// Runs the rendered worker in a fresh context against fakes of the Cache API and fetch, so two
// versions can share one origin's caches the way two deploys do in a browser.

const ORIGIN = 'https://sda.test';
const TEMPLATE = readFileSync(new URL('./sw.js', import.meta.url), 'utf8');
const PRECACHE = ['/', '/lessons/dns', '/offline', '/_astro/app.js'];

function keyOf(request: RequestInfo | URL, ignoreSearch = false): string {
  const url = new URL(request instanceof Request ? request.url : String(request), ORIGIN);
  if (ignoreSearch) url.search = '';
  return url.href;
}

/** One cache. Deleting it from storage leaves this object working but orphaned, as in browsers. */
class FakeCache {
  readonly entries = new Map<string, Response>();

  put(request: RequestInfo | URL, response: Response): Promise<void> {
    this.entries.set(keyOf(request), response);
    return Promise.resolve();
  }

  match(request: RequestInfo | URL, options?: CacheQueryOptions): Promise<Response | undefined> {
    const ignoreSearch = options?.ignoreSearch ?? false;
    for (const [key, response] of this.entries) {
      if (keyOf(key, ignoreSearch) === keyOf(request, ignoreSearch)) {
        return Promise.resolve(response.clone());
      }
    }
    return Promise.resolve(undefined);
  }

  keys(): Promise<Request[]> {
    return Promise.resolve([...this.entries.keys()].map((url) => new Request(url)));
  }
}

class FakeCacheStorage {
  readonly caches = new Map<string, FakeCache>();

  open(name: string): Promise<FakeCache> {
    let cache = this.caches.get(name);
    if (!cache) {
      cache = new FakeCache();
      this.caches.set(name, cache);
    }
    return Promise.resolve(cache);
  }

  has(name: string): Promise<boolean> {
    return Promise.resolve(this.caches.has(name));
  }

  delete(name: string): Promise<boolean> {
    return Promise.resolve(this.caches.delete(name));
  }

  keys(): Promise<string[]> {
    return Promise.resolve([...this.caches.keys()]);
  }

  async match(
    request: RequestInfo | URL,
    options?: MultiCacheQueryOptions,
  ): Promise<Response | undefined> {
    if (options?.cacheName !== undefined) {
      return this.caches.get(options.cacheName)?.match(request, options);
    }
    for (const cache of this.caches.values()) {
      const found = await cache.match(request, options);
      if (found) return found;
    }
    return undefined;
  }

  /** Saved URL paths in one cache, sorted; undefined when the cache does not exist. */
  async saved(name: string): Promise<string[] | undefined> {
    const cache = this.caches.get(name);
    if (!cache) return undefined;
    return (await cache.keys()).map((request) => new URL(request.url).pathname).sort();
  }
}

type Fetch = (request: Request | { url: string }) => Promise<Response>;

/** A same-origin answer, as the network gives it (type "basic", which the worker may keep). */
const online: Fetch = (request) => {
  const response = new Response(`saved ${new URL(request.url).pathname}`);
  Object.defineProperty(response, 'type', { value: 'basic' });
  return Promise.resolve(response);
};
const offline: Fetch = () => Promise.reject(new TypeError('Failed to fetch'));

/** Resolves when `open` is called: holds every response until then. */
function gated(): { fetch: Fetch; open: () => void } {
  let open = (): void => undefined;
  const gate = new Promise<void>((resolve) => {
    open = resolve;
  });
  return {
    fetch: async (request) => {
      await gate;
      return online(request);
    },
    open: () => {
      open();
    },
  };
}

interface FakeEvent {
  waitUntil: (promise: Promise<unknown>) => void;
  respondWith: (promise: Promise<Response>) => void;
  done: () => Promise<unknown>;
  response: () => Promise<Response | undefined>;
}

function fakeEvent(extra: Record<string, unknown> = {}): FakeEvent & Record<string, unknown> {
  const pending: Promise<unknown>[] = [];
  let responded: Promise<Response> | undefined;
  return {
    ...extra,
    waitUntil: (promise) => {
      pending.push(promise);
    },
    respondWith: (promise) => {
      responded = promise;
    },
    done: () => Promise.all(pending),
    response: () => responded ?? Promise.resolve(undefined),
  };
}

/** Starts one version of the worker against shared caches. */
function startWorker(version: string, storage: FakeCacheStorage, fetchFn: { current: Fetch }) {
  const source = renderServiceWorker(TEMPLATE, {
    version,
    base: '/',
    precache: PRECACHE,
    offlineUrl: '/offline',
  });
  const listeners = new Map<string, (event: unknown) => void>();
  const claim = vi.fn(() => Promise.resolve());
  const skipWaiting = vi.fn(() => Promise.resolve());
  class WorkerRequest extends Request {
    constructor(input: RequestInfo | URL, init?: RequestInit) {
      super(typeof input === 'string' ? new URL(input, ORIGIN) : input, init);
    }
  }
  runInNewContext(source, {
    self: {
      location: new URL('/sw.js', ORIGIN),
      addEventListener: (type: string, listener: (event: unknown) => void) => {
        listeners.set(type, listener);
      },
      skipWaiting,
      clients: { claim },
    },
    caches: storage,
    fetch: (request: Request) => fetchFn.current(request),
    Request: WorkerRequest,
    Response,
    URL,
  });

  function dispatch(type: string, event: FakeEvent): FakeEvent {
    const listener = listeners.get(type);
    if (!listener) throw new Error(`The worker has no ${type} listener`);
    listener(event);
    return event;
  }

  return {
    claim,
    skipWaiting,
    install: () => dispatch('install', fakeEvent()).done(),
    activate: () => dispatch('activate', fakeEvent()).done(),
    message: (data: unknown, ports: unknown[] = []) => {
      dispatch('message', fakeEvent({ data, ports }));
    },
    navigate: (path: string) =>
      dispatch(
        'fetch',
        fakeEvent({ request: { method: 'GET', mode: 'navigate', url: `${ORIGIN}${path}` } }),
      ).response(),
    /** A file request (script, font, Pagefind fragment); resolves once its side effects are done. */
    get: async (path: string) => {
      const event = dispatch('fetch', fakeEvent({ request: new Request(`${ORIGIN}${path}`) }));
      const response = await event.response();
      await event.done();
      return response;
    },
  };
}

describe('install', () => {
  test('saves every precache URL under sda-<version>', async () => {
    const storage = new FakeCacheStorage();
    await startWorker('v1', storage, { current: online }).install();
    expect(await storage.saved('sda-v1')).toEqual([...PRECACHE].sort());
  });

  test('fails when the cache it filled was deleted meanwhile (another version activated)', async () => {
    const storage = new FakeCacheStorage();
    const slow = gated();
    // W3 starts installing into sda-v3; its downloads take a while.
    const installing = startWorker('v3', storage, { current: slow.fetch }).install();
    // Meanwhile the learner accepts W2, whose activation deletes every other sda- cache.
    const w2 = startWorker('v2', storage, { current: online });
    await w2.install();
    await w2.activate();
    expect(await storage.has('sda-v3')).toBe(false);

    slow.open(); // W3's writes now land in a deleted cache
    await expect(installing).rejects.toThrow(/sda-v3/);
    expect(await storage.keys()).toEqual(['sda-v2']);
  });

  test('fails, keeping nothing, when a file cannot be saved', async () => {
    const storage = new FakeCacheStorage();
    const failing: Fetch = (request) =>
      new URL(request.url).pathname === '/_astro/app.js'
        ? Promise.resolve(new Response('', { status: 500 }))
        : online(request);
    await expect(startWorker('v1', storage, { current: failing }).install()).rejects.toThrow();
    expect(await storage.keys()).toEqual([]);
  });
});

describe('activate', () => {
  // [inv:OFFLINE-complete-cache]
  test('deletes the older sda- caches once its own is complete, then claims the pages', async () => {
    const storage = new FakeCacheStorage();
    const fetchFn = { current: online };
    await startWorker('v1', storage, fetchFn).install();
    const w2 = startWorker('v2', storage, fetchFn);
    await w2.install();
    await w2.activate();
    expect(await storage.keys()).toEqual(['sda-v2']);
    expect(w2.claim).toHaveBeenCalledTimes(1);
  });

  // [inv:OFFLINE-complete-cache]
  test('saves everything again before deleting older caches when its own was deleted', async () => {
    const storage = new FakeCacheStorage();
    const fetchFn = { current: online };
    await startWorker('v2', storage, fetchFn).install();
    const w3 = startWorker('v3', storage, fetchFn);
    await w3.install();
    // W2 activated after W3 had installed, and deleted sda-v3.
    await storage.delete('sda-v3');

    await w3.activate();
    expect(await storage.saved('sda-v3')).toEqual([...PRECACHE].sort());
    expect(await storage.keys()).toEqual(['sda-v3']);
    expect(w3.claim).toHaveBeenCalledTimes(1);
  });

  // [inv:OFFLINE-complete-cache]
  test('keeps the older cache, and serves from it, when saving again fails offline', async () => {
    const storage = new FakeCacheStorage();
    const fetchFn = { current: online };
    await startWorker('v2', storage, fetchFn).install();
    const w3 = startWorker('v3', storage, fetchFn);
    await w3.install();
    await storage.delete('sda-v3');

    fetchFn.current = offline;
    await w3.activate();
    expect(await storage.saved('sda-v2')).toEqual([...PRECACHE].sort());
    expect(w3.claim).toHaveBeenCalledTimes(1);

    const page = await w3.navigate('/lessons/dns/');
    expect(await page?.text()).toBe('saved /lessons/dns');
    const unknown = await w3.navigate('/lessons/not-a-lesson');
    expect(await unknown?.text()).toBe('saved /offline');
  });
});

describe('fetch', () => {
  test('a page still controlled after its caches were deleted never brings them back', async () => {
    const storage = new FakeCacheStorage();
    const w1 = startWorker('v1', storage, { current: online });
    await w1.install();
    await w1.activate();
    // The page removed the worker (localhost without the opt-in) and deleted the sda- caches,
    // but the worker still controls it until it unloads.
    await storage.delete('sda-v1');
    // Another project on the same localhost port keeps its own cache: never an answer here.
    const other = await storage.open('other-app');
    await other.put(`${ORIGIN}/lessons/dns`, new Response('another project'));

    expect(await (await w1.get('/_astro/lazy-chunk.js'))?.text()).toBe(
      'saved /_astro/lazy-chunk.js',
    );
    expect(await (await w1.navigate('/lessons/dns'))?.text()).toBe('saved /lessons/dns');
    expect(await storage.keys()).toEqual(['other-app']);
  });

  test('a file fetched while the cache is complete is added to it', async () => {
    const storage = new FakeCacheStorage();
    const w1 = startWorker('v1', storage, { current: online });
    await w1.install();
    await w1.get('/_astro/lazy-chunk.js');
    expect(await storage.saved('sda-v1')).toContain('/_astro/lazy-chunk.js');
  });
});

describe('messages', () => {
  test('SKIP_WAITING lets the waiting worker take over', () => {
    const worker = startWorker('v1', new FakeCacheStorage(), { current: online });
    worker.message({ type: 'SKIP_WAITING' });
    expect(worker.skipWaiting).toHaveBeenCalledTimes(1);
  });

  test('GET_VERSION answers with this worker’s version on the port it was given', () => {
    const worker = startWorker('abc123def456', new FakeCacheStorage(), { current: online });
    const port = { postMessage: vi.fn() };
    worker.message({ type: 'GET_VERSION' }, [port]);
    expect(port.postMessage).toHaveBeenCalledWith({ version: 'abc123def456' });
    worker.message({ type: 'GET_VERSION' }); // no port: nothing to answer, no error
  });
});
