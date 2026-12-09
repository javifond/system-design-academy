export interface OfflineOptions {
  /** The site's base path, as `import.meta.env.BASE_URL` gives it. */
  base: string;
  /**
   * Called once per new worker that is installed and waiting while an older one controls the page.
   * `version` asks that worker for its cache version (undefined if it does not answer).
   */
  onUpdateReady: (apply: () => void, version: () => Promise<string | undefined>) => void;
  /**
   * Called once when a new worker takes over this page without this page asking: the learner
   * accepted the update in another tab. This page's HTML is now older than the saved files it
   * links to, so it should reload.
   */
  onUpdatedElsewhere?: (reload: () => void) => void;
}

/**
 * Registers the service worker that keeps the course available offline. A new version waits until
 * the learner calls `apply` (or every tab closes); `apply` lets it take over and reloads this page once.
 */
export async function registerOffline(
  container: ServiceWorkerContainer,
  { base, onUpdateReady, onUpdatedElsewhere }: OfflineOptions,
): Promise<void> {
  const scope = `/${base}/`.replace(/\/{2,}/g, '/');
  const registration = await container.register(`${scope}sw.js`, { scope });
  const reported = new WeakSet<ServiceWorker>();
  let applied = false;
  let reloaded = false;
  let controlled = container.controller !== null;
  let toldElsewhere = false;

  function reloadOnce(): void {
    if (reloaded) return;
    reloaded = true;
    location.reload();
  }

  // Also fires when the first worker claims the page (nothing to replace) or another tab applies
  // an update: only a takeover this page asked for reloads it; one from another tab asks first.
  container.addEventListener('controllerchange', () => {
    const wasControlled = controlled;
    controlled = container.controller !== null;
    if (applied) {
      reloadOnce();
    } else if (wasControlled && !toldElsewhere) {
      toldElsewhere = true;
      onUpdatedElsewhere?.(reloadOnce);
    }
  });

  function report(worker: ServiceWorker): void {
    // No controller means this is the first install: there is no older version to replace.
    if (!container.controller || reported.has(worker)) return;
    reported.add(worker);
    onUpdateReady(
      () => {
        if (container.controller === worker) {
          reloadOnce(); // another tab already let it take over
          return;
        }
        applied = true;
        worker.postMessage({ type: 'SKIP_WAITING' });
      },
      () => workerVersion(worker),
    );
  }

  function watch(worker: ServiceWorker): void {
    worker.addEventListener('statechange', () => {
      if (worker.state === 'installed') report(worker);
    });
  }

  // An update found while the page loaded fired `updatefound` before this listener existed.
  if (registration.waiting) report(registration.waiting);
  if (registration.installing) watch(registration.installing);
  registration.addEventListener('updatefound', () => {
    if (registration.installing) watch(registration.installing);
  });
}

/** Asks a worker for its cache version on a private channel; undefined if it does not answer in time. */
export function workerVersion(
  worker: ServiceWorker,
  timeoutMs = 3000,
): Promise<string | undefined> {
  return new Promise((resolve) => {
    const channel = new MessageChannel();
    const finish = (version: string | undefined): void => {
      clearTimeout(timer);
      channel.port1.close();
      resolve(version);
    };
    const timer = setTimeout(() => {
      finish(undefined);
    }, timeoutMs);
    channel.port1.onmessage = (event: MessageEvent<unknown>) => {
      const { data } = event;
      const version =
        typeof data === 'object' && data !== null ? (data as { version?: unknown }).version : null;
      finish(typeof version === 'string' ? version : undefined);
    };
    try {
      worker.postMessage({ type: 'GET_VERSION' }, [channel.port2]);
    } catch {
      finish(undefined);
    }
  });
}

/**
 * Set to `on` in `localStorage` to keep the offline worker on this machine (localhost, 127.0.0.1)
 * in a production build, as the offline e2e does. Without it a worker from `pnpm preview` would
 * serve its saved pages to `pnpm dev` and to other projects on the same port.
 */
export const LOCAL_OPT_IN_KEY = 'sda:offline-localhost';

function isLocalHost(hostname: string): boolean {
  return (
    hostname === 'localhost' ||
    hostname === '127.0.0.1' ||
    hostname === '[::1]' ||
    hostname.endsWith('.localhost')
  );
}

/** Whether this page runs the offline worker: production builds only, and on this machine only when opted in. */
export function offlineWanted({
  production,
  hostname,
  optIn,
}: {
  production: boolean;
  hostname: string;
  optIn: string | null;
}): boolean {
  if (!production) return false;
  return !isLocalHost(hostname) || optIn === 'on';
}

/**
 * Removes the offline worker where it is not wanted: unregisters every registration whose script
 * is `sw.js` and deletes the `sda-` caches, so saved pages stop answering for this origin.
 */
export async function removeOffline(
  container: ServiceWorkerContainer,
  storage: CacheStorage | undefined,
): Promise<void> {
  const registrations = await container.getRegistrations();
  await Promise.all(
    registrations
      .filter((registration) => {
        const worker = registration.active ?? registration.waiting ?? registration.installing;
        return worker ? new URL(worker.scriptURL).pathname.endsWith('/sw.js') : false;
      })
      .map((registration) => registration.unregister()),
  );
  if (!storage) return;
  const names = await storage.keys();
  await Promise.all(
    names.filter((name) => name.startsWith('sda-')).map((name) => storage.delete(name)),
  );
}
