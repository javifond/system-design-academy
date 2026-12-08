import { expect, test } from 'vitest';
import { exportState, importState } from './export-import';
import { defaultState } from './state-schema';

test('export then import round-trips', () => {
  const state = defaultState();
  state.settings.skipLock = true;
  state.plan.startDate = '2026-12-14';
  const { json } = exportState(state);
  expect(importState(json)).toEqual({ ok: true, state });
});

test('export filename uses the date', () => {
  expect(exportState(defaultState(), new Date('2026-12-08T10:00:00Z')).filename).toBe(
    'sda-progress-2026-12-08.json',
  );
});

test('import rejects non-JSON', () => {
  const result = importState('not json');
  expect(result.ok).toBe(false);
  expect(!result.ok && result.error).toMatch(/not valid JSON/);
});

test('import rejects a wrong shape and names the first bad path', () => {
  const bad = { ...defaultState(), plan: { manualChecked: 'nope' } };
  const result = importState(JSON.stringify(bad));
  expect(result.ok).toBe(false);
  expect(!result.ok && result.error).toMatch(/plan\.manualChecked/);
});

test('import rejects an unknown version', () => {
  const result = importState(JSON.stringify({ version: 7 }));
  expect(result.ok).toBe(false);
  expect(!result.ok && result.error).toMatch(/version/i);
});
