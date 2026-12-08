import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { registerOffline } from './offline-client';

class FakeWorker extends EventTarget {
  state: ServiceWorkerState;
  readonly messages: unknown[] = [];

  constructor(state: ServiceWorkerState = 'installing') {
    super();
    this.state = state;
  }

  postMessage(message: unknown): void {
    this.messages.push(message);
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
