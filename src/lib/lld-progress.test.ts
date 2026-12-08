import { beforeEach, describe, expect, test, vi } from 'vitest';
import type { LldExercise } from '../data/schemas';
import { importState } from './export-import';
import { lldReviewMarkdown } from './review-markdown';
import { createSafeStorage } from './storage';
import { STATE_KEY, defaultState, parseStored } from './state-schema';
import { FakeStorage } from './test-utils';

/** A progress export saved before code exercises existed: no `lld` field. */
const PRE_LLD_EXPORT = `{
  "version": 1,
  "lessons": {
    "client-server-request-lifecycle": {
      "submitted": {
        "at": "2026-12-01T09:30:00.000Z",
        "answers": { "q1": "B", "q2": "Retry storm.", "q3": "Cache the page at the edge." },
        "selfScore": { "q2": ["cause"], "q3": [] }
      }
    },
    "http-https": { "draft": { "q1": "C" } }
  },
  "cards": { "l1-rtt": { "ef": 2.5, "interval": 1, "reps": 1, "due": "2026-12-02" } },
  "mocks": [
    {
      "id": "url-shortener",
      "startedAt": "2026-12-05T18:00:00.000Z",
      "endedAt": "2026-12-05T18:44:00.000Z",
      "notes": { "requirements": "Reads dominate." },
      "selfScore": ["r1"]
    }
  ],
  "plan": { "startDate": "2026-11-30", "manualChecked": ["w1-review"] },
  "settings": { "skipLock": false, "theme": "dark" }
}`;

describe('saved state and exports', () => {
  test('a fresh state has no exercise progress', () => {
    expect(defaultState().lld).toEqual({});
  });

  test('an export made before code exercises existed imports cleanly, with empty exercise progress', () => {
    const result = importState(PRE_LLD_EXPORT);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.state.lld).toEqual({});
    expect(result.state.settings.theme).toBe('dark');
    expect(result.state.mocks[0]?.notes['requirements']).toBe('Reads dominate.');
    expect(result.state.lessons['client-server-request-lifecycle']?.submitted?.answers.q1).toBe(
      'B',
    );
  });

  test('stored state from before the change is read, not treated as corrupt', () => {
    const { state, corrupt } = parseStored(PRE_LLD_EXPORT);
    expect(corrupt).toBe(false);
    expect(state.lld).toEqual({});
  });

  test('progress for an exercise id the site no longer has still imports', () => {
    const json = JSON.stringify({
      ...defaultState(),
      lld: {
        'retired-exercise': {
          draft: 'old code',
          selfScore: ['gone'],
          updatedAt: '2026-12-01T00:00:00.000Z',
        },
      },
    });
    const result = importState(json);
    expect(result.ok).toBe(true);
  });

  test('exercise progress round-trips through export and import', () => {
    const state = defaultState();
    state.lld['payment-adapter'] = {
      draft: 'class A {}',
      selfScore: ['r1'],
      updatedAt: '2026-12-08T10:00:00.000Z',
    };
    const result = importState(JSON.stringify(state));
    expect(result).toEqual({ ok: true, state });
  });

  test('a malformed exercise entry is rejected with a message naming it, not a crash', () => {
    const json = JSON.stringify({ ...defaultState(), lld: { 'payment-adapter': { draft: 42 } } });
    const result = importState(json);
    expect(result.ok).toBe(false);
    expect(!result.ok && result.error).toMatch(/lld\.payment-adapter\.draft/);
  });
});

describe('store mutations', () => {
  type ProgressModule = typeof import('./progress');
  let backing: FakeStorage;
  let progress: ProgressModule;

  beforeEach(async () => {
    backing = new FakeStorage();
    delete (globalThis as { __sdaProgress?: unknown }).__sdaProgress;
    vi.resetModules();
    progress = await import('./progress');
    progress.initProgress(createSafeStorage(() => backing));
  });

  const saved = () =>
    JSON.parse(backing.getItem(STATE_KEY) ?? 'null') as ReturnType<typeof defaultState>;

  test('saveLldDraft stores the text and when it was saved, and persists it', () => {
    progress.saveLldDraft('payment-adapter', 'class A {}', '2026-12-08T10:00:00.000Z');
    const expected = { draft: 'class A {}', updatedAt: '2026-12-08T10:00:00.000Z' };
    expect(progress.$state.get().lld['payment-adapter']).toEqual(expected);
    expect(saved().lld['payment-adapter']).toEqual(expected);
  });

  test('setLldSelfScore keeps the draft, and saving a draft keeps the self-score', () => {
    progress.saveLldDraft('payment-adapter', 'v1', '2026-12-08T10:00:00.000Z');
    progress.setLldSelfScore('payment-adapter', ['r1', 'r3']);
    progress.saveLldDraft('payment-adapter', 'v2', '2026-12-08T10:05:00.000Z');
    expect(progress.$state.get().lld['payment-adapter']).toEqual({
      draft: 'v2',
      selfScore: ['r1', 'r3'],
      updatedAt: '2026-12-08T10:05:00.000Z',
    });
  });

  test('setLldSelfScore copies the ids it is given', () => {
    const ids = ['r1'];
    progress.setLldSelfScore('timeout-retry-decorator', ids);
    ids.push('r2');
    expect(progress.$state.get().lld['timeout-retry-decorator']?.selfScore).toEqual(['r1']);
  });

  test('exercises are saved independently and leave the rest of the state alone', () => {
    const before = progress.$state.get();
    progress.saveLldDraft('payment-adapter', 'a', '2026-12-08T10:00:00.000Z');
    progress.saveLldDraft('permission-composite', 'b', '2026-12-08T10:01:00.000Z');
    const after = progress.$state.get();
    expect(after.lld['payment-adapter']?.draft).toBe('a');
    expect(after.lld['permission-composite']?.draft).toBe('b');
    expect({ ...after, lld: {} }).toEqual({ ...before, lld: {} });
  });
});

describe('lldReviewMarkdown', () => {
  const exercise: LldExercise = {
    id: 'payment-adapter',
    title: 'Two payment providers, one interface',
    pattern: 'adapter',
    prompt: 'Put both providers behind `PaymentGateway`.',
    starter: 'export interface PaymentGateway {}\n',
    solution: 'export class LarkAdapter {}\n',
    rubric: [
      { id: 'r1', criterion: 'One target interface', points: 2 },
      { id: 'r2', criterion: 'Money in minor units', points: 1 },
      { id: 'r3', criterion: 'Errors mapped', points: 1 },
      { id: 'r4', criterion: 'Idempotency key passed on', points: 1 },
    ],
    followUps: ['How would you add a third provider?', 'Where does failover live?'],
  };
  const url = 'https://example.com/lessons/structural-design-patterns#payment-adapter';

  test('builds the fixed review Markdown', () => {
    const markdown = lldReviewMarkdown({
      exercise,
      progress: {
        draft: 'export class LarkAdapter implements PaymentGateway {}\n',
        selfScore: ['r1', 'r4'],
      },
      url,
    });
    expect(markdown).toBe(`# Code design exercise review: Two payment providers, one interface
Source: ${url}

Pattern: Adapter

Please review my TypeScript like a senior interviewer: does it apply the pattern correctly, is it type-safe, what breaks at the edges, and what would a strong candidate add? Then ask me the follow-up questions one at a time.

## Prompt

Put both providers behind \`PaymentGateway\`.

## My answer

\`\`\`ts
export class LarkAdapter implements PaymentGateway {}
\`\`\`

## Rubric (my self-check)

- [x] One target interface (2 pt)
- [ ] Money in minor units (1 pt)
- [ ] Errors mapped (1 pt)
- [x] Idempotency key passed on (1 pt)

**Self-score:** 3/5

## Follow-up questions for you to ask me

1. How would you add a third provider?
2. Where does failover live?
`);
  });

  test('says there is no answer yet when nothing was typed or the starter is unchanged', () => {
    for (const progress of [undefined, {}, { draft: '   \n' }])
      expect(lldReviewMarkdown({ exercise, progress, url })).toContain(
        '## My answer\n\n_No answer yet_\n',
      );
    expect(lldReviewMarkdown({ exercise, progress: { draft: exercise.starter }, url })).toContain(
      '_No answer yet: the starter code is unchanged._',
    );
  });

  test('a fence inside the answer cannot close the code block early', () => {
    const draft = 'const doc = `\n```ts\nx\n```\n`;';
    const markdown = lldReviewMarkdown({ exercise, progress: { draft }, url });
    expect(markdown).toContain(`\`\`\`\`ts\n${draft}\n\`\`\`\`\n`);
  });

  test('ticks for rubric ids the exercise does not have are ignored', () => {
    const markdown = lldReviewMarkdown({
      exercise,
      progress: { selfScore: ['r2', 'retired'] },
      url,
    });
    expect(markdown).toContain('**Self-score:** 1/5');
    expect(markdown).not.toContain('retired');
  });
});
