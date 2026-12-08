export interface SafeStorage {
  get(key: string): string | null;
  set(key: string, value: string): void;
  remove(key: string): void;
  readonly persistent: boolean;
}

const PROBE_KEY = '__sda_probe__';

function defaultBacking(): Storage | undefined {
  return typeof window === 'undefined' ? undefined : window.localStorage;
}

/**
 * localStorage wrapped in try/catch. Falls back to an in-memory map when storage is missing,
 * blocked (private mode, disabled) or full; `persistent` tells the UI whether data will survive.
 */
export function createSafeStorage(
  getBacking: () => Storage | undefined = defaultBacking,
): SafeStorage {
  const memory = new Map<string, string>();
  let backing: Storage | undefined;

  try {
    backing = getBacking();
    backing?.setItem(PROBE_KEY, '1');
    backing?.removeItem(PROBE_KEY);
  } catch {
    backing = undefined;
  }

  function fallBackToMemory(): void {
    if (!backing) return;
    try {
      for (let i = 0; i < backing.length; i += 1) {
        const key = backing.key(i);
        if (key !== null) memory.set(key, backing.getItem(key) ?? '');
      }
    } catch {
      // Reading failed too; keep whatever memory already holds.
    }
    backing = undefined;
  }

  return {
    get persistent() {
      return backing !== undefined;
    },
    get(key) {
      if (backing) {
        try {
          return backing.getItem(key);
        } catch {
          fallBackToMemory();
        }
      }
      return memory.get(key) ?? null;
    },
    set(key, value) {
      if (backing) {
        try {
          backing.setItem(key, value);
          return;
        } catch {
          fallBackToMemory();
        }
      }
      memory.set(key, value);
    },
    remove(key) {
      if (backing) {
        try {
          backing.removeItem(key);
          return;
        } catch {
          fallBackToMemory();
        }
      }
      memory.delete(key);
    },
  };
}
