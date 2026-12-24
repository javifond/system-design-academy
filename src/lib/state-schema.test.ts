import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import {
  ImportError,
  STATE_KEY,
  defaultState,
  migrate,
  parseStored,
  planStart,
} from './state-schema';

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

test('migrate says what a wrong value should have been', () => {
  const wrongType = { ...defaultState(), settings: { skipLock: 'yes', theme: 'system' } };
  expect(() => migrate(wrongType)).toThrow('at settings.skipLock: expected boolean');
  const wrongTheme = { ...defaultState(), settings: { skipLock: false, theme: 'sepia' } };
  expect(() => migrate(wrongTheme)).toThrow(
    'at settings.theme: expected one of system, light, dark',
  );
  const wrongDate = { ...defaultState(), plan: { startDate: '8 Dec', manualChecked: [] } };
  expect(() => migrate(wrongDate)).toThrow('at plan.startDate: expected the regex format');
});

// [inv:PROGRESS-old-saves]
test('older saves without code exercise progress get an empty record', () => {
  const older: Record<string, unknown> = { ...defaultState() };
  delete older['lld'];
  expect(migrate(older).lld).toEqual({});
});

// [inv:PROGRESS-old-saves]
test('progress saved by the first release still loads in full, from the same key', () => {
  // Written out, not built from today's code: this is what learners' browsers hold. Never edit it.
  const FIRST_RELEASE = `{"version":1,
    "lessons":{
      "client-server-request-lifecycle":{"draft":{"q1":"B","q2":"retry storm"},
        "submitted":{"at":"2026-12-08T10:00:00.000Z",
          "answers":{"q1":"B","q2":"retry storm","q3":"add jitter"},
          "selfScore":{"q2":["a"],"q3":[]}}},
      "http-https":{"draft":{"q3":"HTTP/3"}}},
    "cards":{"l1-dns":{"ef":2.5,"interval":6,"reps":2,"due":"2026-12-14"}},
    "mocks":[{"id":"url-shortener","startedAt":"2026-12-08T11:00:00.000Z",
      "endedAt":"2026-12-08T11:45:00.000Z","notes":{"requirements":"100:1 reads"},
      "selfScore":["scope"]}],
    "plan":{"startDate":"2026-12-08","manualChecked":["w1-mock"]},
    "settings":{"skipLock":true,"theme":"dark"}}`;
  expect(parseStored(FIRST_RELEASE)).toEqual({
    state: { ...(JSON.parse(FIRST_RELEASE) as object), lld: {} },
    corrupt: false,
  });

  expect(STATE_KEY).toBe('sda:v1');
  // The theme script runs before any module loads, so it repeats the key by hand.
  const themeScript = new URL('../components/layout/ThemeScript.astro', import.meta.url);
  expect(readFileSync(themeScript, 'utf8')).toContain(`localStorage.getItem('${STATE_KEY}')`);
});

// [inv:PROGRESS-old-saves]
test('a save from the single-course site loads in full, its plan date still on foundations', () => {
  // Written out, not built from today's code: this is what learners' browsers hold. Never edit it.
  const SINGLE_COURSE = `{"version":1,
    "lessons":{"request-path":{"submitted":{"at":"2026-12-23T10:00:00.000Z",
      "answers":{"q1":"B","q2":"two","q3":"three"},"selfScore":{"q2":["a"],"q3":[]}}}},
    "cards":{"l1-dns":{"ef":2.5,"interval":6,"reps":2,"due":"2026-12-29"}},
    "mocks":[],
    "plan":{"startDate":"2026-12-21","manualChecked":["m1-cards"]},
    "settings":{"skipLock":false,"theme":"light"},
    "lld":{"payment-adapter":{"draft":"class A {}","updatedAt":"2026-12-23T11:00:00.000Z"}}}`;
  const { state, corrupt } = parseStored(SINGLE_COURSE);
  expect(corrupt).toBe(false);
  expect(state).toEqual(JSON.parse(SINGLE_COURSE));
  expect(planStart(state, 'foundations')).toBe('2026-12-21');
  expect(planStart(state, 'harness-engineering')).toBeUndefined();
});

test('the start dates of other courses round-trip and are checked like the first', () => {
  const plan = { manualChecked: [], startDates: { 'harness-engineering': '2027-01-04' } };
  const state = migrate({ ...defaultState(), plan });
  expect(planStart(state, 'harness-engineering')).toBe('2027-01-04');
  expect(planStart(state, 'foundations')).toBeUndefined();
  const wrong = { ...plan, startDates: { 'harness-engineering': '4 Jan' } };
  expect(() => migrate({ ...defaultState(), plan: wrong })).toThrow(
    'at plan.startDates.harness-engineering',
  );
});

test('migrate explains when a file is not a progress export at all', () => {
  for (const input of [{}, { name: 'package' }, [], 'text', null]) {
    expect(() => migrate(input)).toThrow(
      "This file isn't a System Design Academy progress export.",
    );
  }
});
