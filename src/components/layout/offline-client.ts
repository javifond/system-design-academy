export interface OfflineOptions {
  /** The site's base path, as `import.meta.env.BASE_URL` gives it. */
  base: string;
  /** Called once per new worker that is installed and waiting while an older one controls the page. */
  onUpdateReady: (apply: () => void) => void;
}

/**
 * Registers the service worker that keeps the course available offline. A new version waits until
 * the learner calls `apply` (or every tab closes); `apply` lets it take over and reloads this page once.
 */
export async function registerOffline(
  container: ServiceWorkerContainer,
  { base, onUpdateReady }: OfflineOptions,
): Promise<void> {
  const scope = `/${base}/`.replace(/\/{2,}/g, '/');
  const registration = await container.register(`${scope}sw.js`, { scope });
  const reported = new WeakSet<ServiceWorker>();
  let applied = false;
  let reloaded = false;

  function reloadOnce(): void {
    if (reloaded) return;
    reloaded = true;
    location.reload();
  }

  // Also fires when the first worker claims the page, or another tab applies an update: only a
  // takeover this page asked for reloads it.
  container.addEventListener('controllerchange', () => {
    if (applied) reloadOnce();
  });

  function report(worker: ServiceWorker): void {
    // No controller means this is the first install: there is no older version to replace.
    if (!container.controller || reported.has(worker)) return;
    reported.add(worker);
    onUpdateReady(() => {
      if (container.controller === worker) {
        reloadOnce(); // another tab already let it take over
        return;
      }
      applied = true;
      worker.postMessage({ type: 'SKIP_WAITING' });
    });
  }

  if (registration.waiting) report(registration.waiting);
  registration.addEventListener('updatefound', () => {
    const worker = registration.installing;
    if (!worker) return;
    worker.addEventListener('statechange', () => {
      if (worker.state === 'installed') report(worker);
    });
  });
}
