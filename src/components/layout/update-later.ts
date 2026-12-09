/** Where a tab remembers "Later" (sessionStorage, which survives reloads and restored sessions). */
export const LATER_KEY = 'sda:update-later';

/** How long "Later" holds before the prompt shows again. */
export const LATER_FOR_MS = 12 * 60 * 60 * 1000;

/** The value to save when the learner chooses "Later" for the waiting `version` at `now`. */
export function laterChoice(version: string | undefined, now: number): string {
  return JSON.stringify({ at: now, version: version ?? null });
}

/**
 * Whether a saved "Later" still hides the prompt for the waiting `version`: only for that same
 * version, and only for 12 hours. A newer deploy, an expired choice, the old value with no expiry
 * ("1") or anything unreadable shows the prompt again.
 */
export function laterHolds(
  saved: string | null,
  version: string | undefined,
  now: number,
): boolean {
  if (!saved) return false;
  let choice: unknown;
  try {
    choice = JSON.parse(saved);
  } catch {
    return false;
  }
  if (typeof choice !== 'object' || choice === null) return false;
  const { at, version: chosen } = choice as { at?: unknown; version?: unknown };
  if (typeof at !== 'number' || now < at || now - at >= LATER_FOR_MS) return false;
  return chosen === (version ?? null);
}
