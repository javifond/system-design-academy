import { ImportError, migrate, type AppState } from './state-schema';

export function exportState(
  state: AppState,
  now: Date = new Date(),
): { filename: string; json: string } {
  return {
    filename: `sda-progress-${now.toISOString().slice(0, 10)}.json`,
    json: JSON.stringify(state, null, 2),
  };
}

export function importState(
  json: string,
): { ok: true; state: AppState } | { ok: false; error: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch {
    return { ok: false, error: 'That file is not valid JSON.' };
  }
  try {
    return { ok: true, state: migrate(parsed) };
  } catch (error) {
    if (error instanceof ImportError) return { ok: false, error: error.message };
    throw error;
  }
}
