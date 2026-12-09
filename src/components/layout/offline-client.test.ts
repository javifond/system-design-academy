import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import {
  LOCAL_OPT_IN_KEY,
  offlineWanted,
  registerOffline,
  removeOffline,
  workerVersion,
} from './offline-client';

class FakeWorker extends EventTarget {
  state: ServiceWorkerState;
  readonly messages: unknown[] = [];
  /** What the worker answers to GET_VERSION; undefined: it never answers. */
  version: string | undefined;

  constructor(state: ServiceWorkerState = 'installing', version?: string) {
    super();
    this.state = state;
    this.version = version;
  }

  postMessage(message: unknown, transfer: Transferable[] = []): void {
    this.messages.push(message);
    const [port] = transfer;
    const asked = (message as { type?: unknown } | null)?.type === 'GET_VERSION';
    if (asked && this.version !== undefined && port instanceof MessagePort) {
      port.postMessage({ version: this.version });
    }
  }

  moveTo(state: ServiceWorkerState): void {
    this.state = state;
    this.dispatchEvent(new Event('statechange'));
  }
}

class FakeRegistration extends EventTarget {
  installing: FakeWorker | null = null;
  waiting: FakeWorker | null = null;
  active: FakeWorker | null = null;

  /** The browser found a new worker script and started installing it. */
  find(worker: FakeWorker): void {
    this.installing = worker;
    this.dispatchEvent(new Event('updatefound'));
  }
}

class FakeContainer extends EventTarget {
  controller: FakeWorker | null = null;
  readonly registration = new FakeRegistration();
  readonly calls: { url: string; options: RegistrationOptions | undefined }[] = [];

  register(url: string, options?: RegistrationOptions): Promise<FakeRegistration> {
    this.calls.push({ url, options });
    return Promise.resolve(this.registration);
  }

  /** The waiting worker took over this page. */
  takeOver(worker: FakeWorker): void {
    this.controller = worker;
    this.dispatchEvent(new Event('controllerchange'));
  }
}

function asContainer(fake: FakeContainer): ServiceWorkerContainer {
  return fake as unknown as ServiceWorkerContainer;
}

let reload: ReturnType<typeof vi.fn>;

beforeEach(() => {
  reload = vi.fn();
  vi.stubGlobal('location', { reload });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('registerOffline', () => {
  test('registers the worker at the base with the base as its scope', async () => {
    for (const base of ['/', '/sda/', '/sda']) {
      const container = new FakeContainer();
      await registerOffline(asContainer(container), { base, onUpdateReady: vi.fn() });
      const expected = base === '/' ? '/' : '/sda/';
      expect(container.calls).toEqual([{ url: `${expected}sw.js`, options: { scope: expected } }]);
    }
  });

  test('stays quiet on the first install, when no worker controls the page yet', async () => {
    const container = new FakeContainer();
    const onUpdateReady = vi.fn();
    await registerOffline(asContainer(container), { base: '/', onUpdateReady });

    const first = new FakeWorker();
    container.registration.find(first);
    first.moveTo('installed');
    first.moveTo('activated');
    container.takeOver(first); // clients.claim()

    expect(onUpdateReady).not.toHaveBeenCalled();
    expect(reload).not.toHaveBeenCalled();
  });

  test('reports an update once a new worker has installed while another controls the page', async () => {
    const container = new FakeContainer();
    container.controller = new FakeWorker('activated');
    const onUpdateReady = vi.fn();
    await registerOffline(asContainer(container), { base: '/', onUpdateReady });

    const next = new FakeWorker();
    container.registration.find(next);
    expect(onUpdateReady).not.toHaveBeenCalled();
    next.moveTo('installed');
    expect(onUpdateReady).toHaveBeenCalledTimes(1);
  });

  test('reports a worker that was already waiting when the page loaded', async () => {
    const container = new FakeContainer();
    container.controller = new FakeWorker('activated');
    container.registration.waiting = new FakeWorker('installed');
    const onUpdateReady = vi.fn();
    await registerOffline(asContainer(container), { base: '/', onUpdateReady });
    expect(onUpdateReady).toHaveBeenCalledTimes(1);
  });

  test('reports a worker that was already installing when the page registered', async () => {
    const container = new FakeContainer();
    container.controller = new FakeWorker('activated');
    // updatefound fired before registerOffline could listen for it.
    const early = new FakeWorker('installing');
    container.registration.installing = early;
    const onUpdateReady = vi.fn();
    await registerOffline(asContainer(container), { base: '/', onUpdateReady });
    expect(onUpdateReady).not.toHaveBeenCalled();

    container.registration.installing = null;
    container.registration.waiting = early;
    early.moveTo('installed');
    expect(onUpdateReady).toHaveBeenCalledTimes(1);
  });

  test('reports each waiting worker once', async () => {
    const container = new FakeContainer();
    container.controller = new FakeWorker('activated');
    const waiting = new FakeWorker('installed');
    container.registration.waiting = waiting;
    const onUpdateReady = vi.fn();
    await registerOffline(asContainer(container), { base: '/', onUpdateReady });

    // The same worker reported again, as some browsers do.
    container.registration.find(waiting);
    waiting.moveTo('installed');
    expect(onUpdateReady).toHaveBeenCalledTimes(1);

    const newer = new FakeWorker();
    container.registration.find(newer);
    newer.moveTo('installed');
    expect(onUpdateReady).toHaveBeenCalledTimes(2);
  });

  test('a worker that fails to install is not reported', async () => {
    const container = new FakeContainer();
    container.controller = new FakeWorker('activated');
    const onUpdateReady = vi.fn();
    await registerOffline(asContainer(container), { base: '/', onUpdateReady });
    const broken = new FakeWorker();
    container.registration.find(broken);
    broken.moveTo('redundant');
    expect(onUpdateReady).not.toHaveBeenCalled();
  });

  test('apply asks the waiting worker to take over, then reloads once', async () => {
    const container = new FakeContainer();
    container.controller = new FakeWorker('activated');
    let apply: (() => void) | undefined;
    await registerOffline(asContainer(container), {
      base: '/',
      onUpdateReady: (fn) => {
        apply = fn;
      },
    });
    const next = new FakeWorker();
    container.registration.find(next);
    next.moveTo('installed');

    expect(reload).not.toHaveBeenCalled();
    apply?.();
    expect(next.messages).toEqual([{ type: 'SKIP_WAITING' }]);
    expect(reload).not.toHaveBeenCalled(); // waits for the new worker to take over

    next.moveTo('activated');
    container.takeOver(next);
    container.takeOver(next); // a second controllerchange must not reload again
    expect(reload).toHaveBeenCalledTimes(1);
  });

  test('never reloads when the learner did not ask', async () => {
    const container = new FakeContainer();
    container.controller = new FakeWorker('activated');
    await registerOffline(asContainer(container), { base: '/', onUpdateReady: vi.fn() });
    const next = new FakeWorker();
    container.registration.find(next);
    next.moveTo('installed');
    // Another tab accepted the update.
    next.moveTo('activated');
    container.takeOver(next);
    expect(reload).not.toHaveBeenCalled();
  });

  test('the update can say which version is waiting, asked only when wanted', async () => {
    const container = new FakeContainer();
    container.controller = new FakeWorker('activated', 'v1');
    let version: (() => Promise<string | undefined>) | undefined;
    await registerOffline(asContainer(container), {
      base: '/',
      onUpdateReady: (_apply, askVersion) => {
        version = askVersion;
      },
    });
    const next = new FakeWorker('installing', 'v2');
    container.registration.find(next);
    next.moveTo('installed');
    expect(next.messages).toEqual([]);
    expect(await version?.()).toBe('v2');
    expect(next.messages).toEqual([{ type: 'GET_VERSION' }]);
  });

  test('a takeover this page did not ask for (another tab updated) asks to reload, once', async () => {
    const container = new FakeContainer();
    container.controller = new FakeWorker('activated');
    const onUpdatedElsewhere = vi.fn();
    await registerOffline(asContainer(container), {
      base: '/',
      onUpdateReady: vi.fn(),
      onUpdatedElsewhere,
    });
    const next = new FakeWorker();
    container.registration.find(next);
    next.moveTo('installed');
    next.moveTo('activated');
    container.takeOver(next); // another tab chose Reload to update
    container.takeOver(next);

    expect(onUpdatedElsewhere).toHaveBeenCalledTimes(1);
    expect(reload).not.toHaveBeenCalled();
    const [[reloadPage]] = onUpdatedElsewhere.mock.calls as [[() => void]];
    reloadPage();
    reloadPage();
    expect(reload).toHaveBeenCalledTimes(1);
  });

  test('the first worker claiming the page is not an update from another tab', async () => {
    const container = new FakeContainer();
    const onUpdatedElsewhere = vi.fn();
    await registerOffline(asContainer(container), {
      base: '/',
      onUpdateReady: vi.fn(),
      onUpdatedElsewhere,
    });
    const first = new FakeWorker();
    container.registration.find(first);
    first.moveTo('installed');
    first.moveTo('activated');
    container.takeOver(first); // clients.claim()
    expect(onUpdatedElsewhere).not.toHaveBeenCalled();

    // A later deploy accepted in another tab does count.
    const next = new FakeWorker();
    container.registration.find(next);
    next.moveTo('installed');
    next.moveTo('activated');
    container.takeOver(next);
    expect(onUpdatedElsewhere).toHaveBeenCalledTimes(1);
  });

  test('the page that applied the update reloads without asking', async () => {
    const container = new FakeContainer();
    container.controller = new FakeWorker('activated');
    const onUpdatedElsewhere = vi.fn();
    let apply: (() => void) | undefined;
    await registerOffline(asContainer(container), {
      base: '/',
      onUpdateReady: (fn) => {
        apply = fn;
      },
      onUpdatedElsewhere,
    });
    const next = new FakeWorker();
    container.registration.find(next);
    next.moveTo('installed');
    apply?.();
    next.moveTo('activated');
    container.takeOver(next);
    expect(reload).toHaveBeenCalledTimes(1);
    expect(onUpdatedElsewhere).not.toHaveBeenCalled();
  });

  test('apply reloads at once when another tab already let the new worker take over', async () => {
    const container = new FakeContainer();
    container.controller = new FakeWorker('activated');
    let apply: (() => void) | undefined;
    await registerOffline(asContainer(container), {
      base: '/',
      onUpdateReady: (fn) => {
        apply = fn;
      },
    });
    const next = new FakeWorker();
    container.registration.find(next);
    next.moveTo('installed');
    next.moveTo('activated');
    container.takeOver(next);

    apply?.();
    apply?.();
    expect(reload).toHaveBeenCalledTimes(1);
  });
});

describe('workerVersion', () => {
  test('asks the worker on a private channel and returns its answer', async () => {
    const worker = new FakeWorker('installed', 'abc123def456');
    expect(await workerVersion(worker as unknown as ServiceWorker)).toBe('abc123def456');
  });

  test('gives up on a worker that does not answer (an older one)', async () => {
    const silent = new FakeWorker('installed');
    expect(await workerVersion(silent as unknown as ServiceWorker, 20)).toBeUndefined();
  });
});

describe('offlineWanted', () => {
  test('a production build on a real host runs the worker', () => {
    for (const hostname of ['sda.example.com', 'example.vercel.app', '192.168.1.20']) {
      expect(offlineWanted({ production: true, hostname, optIn: null })).toBe(true);
    }
  });

  test('a production build on this machine runs it only when opted in', () => {
    for (const hostname of ['localhost', '127.0.0.1', '[::1]', 'sda.localhost']) {
      expect(offlineWanted({ production: true, hostname, optIn: null })).toBe(false);
      expect(offlineWanted({ production: true, hostname, optIn: 'off' })).toBe(false);
      expect(offlineWanted({ production: true, hostname, optIn: 'on' })).toBe(true);
    }
  });

  test('a development build never runs it, opted in or not', () => {
    for (const hostname of ['localhost', 'sda.example.com']) {
      expect(offlineWanted({ production: false, hostname, optIn: 'on' })).toBe(false);
    }
  });

  test('the opt-in lives under its own key, apart from saved progress', () => {
    expect(LOCAL_OPT_IN_KEY).toBe('sda:offline-localhost');
  });
});

describe('removeOffline', () => {
  function registration(scriptURL: string | null) {
    const worker = scriptURL === null ? null : { scriptURL };
    return {
      active: worker,
      waiting: null,
      installing: null,
      unregister: vi.fn(() => Promise.resolve(true)),
    };
  }

  class FakeCaches {
    names = new Set(['sda-abc123', 'sda-def456', 'other-app']);
    keys(): Promise<string[]> {
      return Promise.resolve([...this.names]);
    }
    delete(name: string): Promise<boolean> {
      return Promise.resolve(this.names.delete(name));
    }
  }

  test('unregisters every worker whose script is sw.js and deletes the sda- caches', async () => {
    const ours = registration('http://localhost:4321/sw.js');
    const sub = registration('http://localhost:4321/sda/sw.js?v=2');
    const other = registration('http://localhost:4321/firebase-messaging.js');
    const container = { getRegistrations: () => Promise.resolve([ours, sub, other]) };
    const storage = new FakeCaches();

    await removeOffline(
      container as unknown as ServiceWorkerContainer,
      storage as unknown as CacheStorage,
    );

    expect(ours.unregister).toHaveBeenCalledTimes(1);
    expect(sub.unregister).toHaveBeenCalledTimes(1);
    expect(other.unregister).not.toHaveBeenCalled();
    expect([...storage.names]).toEqual(['other-app']);
  });

  test('copes with a registration that has no worker and with no Cache API', async () => {
    const empty = registration(null);
    const container = { getRegistrations: () => Promise.resolve([empty]) };
    await expect(
      removeOffline(container as unknown as ServiceWorkerContainer, undefined),
    ).resolves.toBeUndefined();
    expect(empty.unregister).not.toHaveBeenCalled();
  });
});
