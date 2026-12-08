import { expect, test } from 'vitest';
import { ImportError, defaultState, migrate, parseStored } from './state-schema';

test('null storage yields the default state, not corrupt', () => {
  expect(parseStored(null)).toEqual({ state: defaultState(), corrupt: false });
});

test('unparseable JSON yields the default state flagged corrupt', () => {
  expect(parseStored('{oops')).toEqual({ state: defaultState(), corrupt: true });
});

test('unknown version yields the default state flagged corrupt', () => {
  expect(parseStored(JSON.stringify({ version: 99 }))).toEqual({
    state: defaultState(),
    corrupt: true,
  });
});

test('a valid state round-trips', () => {
  const state = defaultState();
  state.settings.skipLock = true;
  state.lessons['client-server-request-lifecycle'] = { draft: { q1: 'B', q2: 'retry storm' } };
  expect(parseStored(JSON.stringify(state))).toEqual({ state, corrupt: false });
});

test('migrate rejects an unknown version with ImportError', () => {
  expect(() => migrate({ version: 2 })).toThrow(ImportError);
});

test('migrate rejects a wrong shape with ImportError naming the path', () => {
  const bad = { ...defaultState(), settings: { skipLock: 'yes', theme: 'system' } };
  expect(() => migrate(bad)).toThrow(/settings\.skipLock/);
});

test('migrate explains when a file is not a progress export at all', () => {
  for (const input of [{}, { name: 'package' }, [], 'text', null]) {
    expect(() => migrate(input)).toThrow(
      "This file isn't a System Design Academy progress export.",
    );
  }
});
