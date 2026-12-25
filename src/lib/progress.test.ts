import { beforeEach, describe, expect, test, vi } from 'vitest';
import { LESSONS, courseBySlug } from '../data/curriculum';
import { createSafeStorage } from './storage';
import { STATE_KEY, defaultState, parseStored, planStart } from './state-schema';
import { FakeStorage } from './test-utils';

type ProgressModule = typeof import('./progress');

function slugAt(index: number): string {
  const lesson = LESSONS[index];
  if (!lesson) throw new Error(`No lesson at ${String(index)}`);
  return lesson.slug;
}
const L1 = slugAt(0);
const L2 = slugAt(1);
const L3 = slugAt(2);
const [H1, H2] = (courseBySlug('harness-engineering')?.lessons ?? []).map((l) => l.slug) as [
  string,
  string,
];
const answers = { q1: 'B', q2: 'two', q3: 'three' } as const;

let backing: FakeStorage;
let progress: ProgressModule;

async function freshProgress(): Promise<ProgressModule> {
  delete (globalThis as { __sdaProgress?: unknown }).__sdaProgress;
  vi.resetModules();
  return import('./progress');
}

beforeEach(async () => {
  backing = new FakeStorage();
  progress = await freshProgress();
});

describe('unlock rules', () => {
  test('every lesson is open on a fresh state', () => {
    expect(LESSONS.every((l) => progress.isUnlocked(defaultState(), l.slug))).toBe(true);
  });

  // [inv:PROGRESS-old-saves]
  test('a save from before strict order opens every lesson, whatever its skipLock says', () => {
    for (const skipLock of [true, false]) {
      const { state, corrupt } = parseStored(
        JSON.stringify({ ...defaultState(), settings: { skipLock, theme: 'dark' } }),
      );
      expect(corrupt).toBe(false);
      expect(state.settings).toEqual({ skipLock, theme: 'dark' });
      expect(LESSONS.every((l) => progress.isUnlocked(state, l.slug))).toBe(true);
    }
  });

  describe('in strict order', () => {
    beforeEach(() => {
      progress.initProgress(createSafeStorage(() => backing));
      progress.updateSettings({ strictOrder: true });
    });
    const open = (slug: string) => progress.isUnlocked(progress.$state.get(), slug);

    test('lesson 2 is locked until lesson 1 is submitted', () => {
      expect(open(L1)).toBe(true);
      expect(open(L2)).toBe(false);
      progress.submitQuiz(L1, answers);
      expect(open(L2)).toBe(true);
      expect(open(L3)).toBe(false);
    });

    test('each course opens at its own lesson 1 and unlocks on its own', () => {
      expect(open(H1)).toBe(true);
      progress.submitQuiz(L1, answers);
      expect(open(H2)).toBe(false);
      progress.submitQuiz(H1, answers);
      expect(open(H2)).toBe(true);
      expect(open(L3)).toBe(false);
    });

    test('finishing a course does not carry over into the next one', () => {
      for (const lesson of courseBySlug('foundations')?.lessons ?? [])
        progress.submitQuiz(lesson.slug, answers);
      expect(progress.nextLessonSlug(progress.$state.get(), 'foundations')).toBeUndefined();
      expect(progress.nextLessonSlug(progress.$state.get(), 'harness-engineering')).toBe(H1);
      expect(open(H2)).toBe(false);
    });

    test('turning it off opens everything again', () => {
      progress.updateSettings({ strictOrder: false });
      expect(LESSONS.every((l) => open(l.slug))).toBe(true);
    });
  });
});

describe('mutations', () => {
  beforeEach(() => {
    progress.initProgress(createSafeStorage(() => backing));
  });

  test('a second submit does not change the first submission', () => {
    progress.submitQuiz(L1, answers, new Date('2026-12-08T10:00:00Z'));
    progress.submitQuiz(L1, { q1: 'A', q2: 'x', q3: 'y' }, new Date('2026-12-09T10:00:00Z'));
    const submitted = progress.$state.get().lessons[L1]?.submitted;
    expect(submitted?.at).toBe('2026-12-08T10:00:00.000Z');
    expect(submitted?.answers.q1).toBe('B');
  });

  test('nextLessonSlug advances as quizzes are submitted', () => {
    expect(progress.nextLessonSlug(progress.$state.get(), 'foundations')).toBe(L1);
    progress.submitQuiz(L1, answers);
    expect(progress.nextLessonSlug(progress.$state.get(), 'foundations')).toBe(L2);
  });

  test('weekCompletion counts submitted lessons in a week', () => {
    progress.submitQuiz(L1, answers);
    const week = (course: 'foundations' | 'harness-engineering', n: 1 | 2) =>
      progress.weekCompletion(progress.$state.get(), course, n);
    expect(week('foundations', 1)).toEqual({ done: 1, total: 3 });
    expect(week('foundations', 2)).toEqual({ done: 0, total: 3 });
    expect(week('harness-engineering', 1)).toEqual({ done: 0, total: 3 });
  });

  test('courseCompletion counts submitted lessons in one course', () => {
    progress.submitQuiz(L1, answers);
    progress.submitQuiz(L2, answers);
    progress.submitQuiz(H1, answers);
    const state = progress.$state.get();
    expect(progress.courseCompletion(state, 'foundations')).toEqual({ done: 2, total: 9 });
    expect(progress.courseCompletion(state, 'harness-engineering')).toEqual({ done: 1, total: 9 });
  });

  test('saveDraft and setSelfScore persist to storage', () => {
    progress.saveDraft(L1, { q2: 'draft' });
    progress.submitQuiz(L1, answers);
    progress.setSelfScore(L1, 'q2', ['a', 'b']);
    const stored = JSON.parse(backing.getItem(STATE_KEY) ?? '{}') as ReturnType<
      typeof defaultState
    >;
    expect(stored.lessons[L1]?.submitted?.selfScore.q2).toEqual(['a', 'b']);
  });

  test('updateSettings merges a patch', () => {
    progress.updateSettings({ theme: 'dark' });
    expect(progress.$state.get().settings).toEqual({ skipLock: false, theme: 'dark' });
  });

  test('resetState returns to the default state', () => {
    progress.submitQuiz(L1, answers);
    progress.resetState();
    expect(progress.$state.get()).toEqual(defaultState());
  });
});

describe('loading and syncing', () => {
  test('loads an existing stored state', () => {
    const state = defaultState();
    state.settings.skipLock = true;
    backing.setItem(STATE_KEY, JSON.stringify(state));
    progress.initProgress(createSafeStorage(() => backing));
    expect(progress.$state.get().settings.skipLock).toBe(true);
  });

  // [inv:PROGRESS-corrupt-backup]
  test('backs up corrupt stored state and sets a notice', () => {
    backing.setItem(STATE_KEY, '{oops');
    progress.initProgress(createSafeStorage(() => backing));
    const backupKey = backing.keys().find((k) => k.startsWith(`${STATE_KEY}:corrupt:`));
    expect(backupKey).toBeDefined();
    expect(backing.getItem(backupKey ?? '')).toBe('{oops');
    expect(progress.$notice.get()).toMatch(/reset/i);
    expect(progress.$state.get()).toEqual(defaultState());
  });

  test('reports persistence from the storage wrapper', () => {
    progress.initProgress(createSafeStorage(() => undefined));
    expect(progress.$persistent.get()).toBe(false);
  });

  test('a page restored from the back/forward cache re-reads saved progress before writing', () => {
    const target = new EventTarget();
    vi.stubGlobal('window', target);
    try {
      progress.initProgress(createSafeStorage(() => backing));
      // Another page in this tab changed progress while this one sat in the cache (no storage event).
      const elsewhere = defaultState();
      elsewhere.settings.skipLock = true;
      backing.setItem(STATE_KEY, JSON.stringify(elsewhere));
      const event = new Event('pageshow') as Event & { persisted: boolean };
      Object.assign(event, { persisted: true });
      target.dispatchEvent(event);
      expect(progress.$state.get().settings.skipLock).toBe(true);
      // A later local change must not roll the other page's change back.
      progress.saveDraft(L1, { q1: 'A' });
      const saved = JSON.parse(backing.getItem(STATE_KEY) ?? '{}') as {
        settings: { skipLock: boolean };
      };
      expect(saved.settings.skipLock).toBe(true);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  test('applies a storage event from another tab', () => {
    const target = new EventTarget();
    vi.stubGlobal('window', target);
    try {
      progress.initProgress(createSafeStorage(() => backing));
      const next = defaultState();
      next.settings.skipLock = true;
      const event = new Event('storage') as Event & { key: string; newValue: string };
      Object.assign(event, { key: STATE_KEY, newValue: JSON.stringify(next) });
      target.dispatchEvent(event);
      expect(progress.$state.get().settings.skipLock).toBe(true);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  test('initProgress is idempotent', () => {
    progress.initProgress(createSafeStorage(() => backing));
    progress.submitQuiz(L1, answers);
    progress.initProgress(createSafeStorage(() => new FakeStorage()));
    expect(progress.isSubmitted(progress.$state.get(), L1)).toBe(true);
  });

  test('two module instances share one store via globalThis', async () => {
    vi.resetModules();
    const again = await import('./progress');
    expect(again.$state).toBe(progress.$state);
  });
});

describe('flashcard reviews', () => {
  test('reviewCard schedules the card and persists it', () => {
    progress.initProgress(createSafeStorage(() => backing));
    progress.reviewCard('l1-stateless', 'good', '2026-12-08');
    expect(progress.$state.get().cards['l1-stateless']).toEqual({
      ef: 2.5,
      interval: 1,
      reps: 1,
      due: '2026-12-09',
    });
    const saved = JSON.parse(backing.getItem(STATE_KEY) ?? '{}') as {
      cards: Record<string, unknown>;
    };
    expect(saved.cards['l1-stateless']).toBeDefined();
  });
});

describe('plan', () => {
  test('setPlanStart stores a calendar date and clears it with undefined', () => {
    progress.initProgress(createSafeStorage(() => backing));
    progress.setPlanStart('foundations', '2026-12-07');
    expect(progress.$state.get().plan.startDate).toBe('2026-12-07');
    progress.setPlanStart('foundations', undefined);
    expect('startDate' in progress.$state.get().plan).toBe(false);
  });

  test('each course keeps its own start date, whichever is set or cleared', () => {
    progress.initProgress(createSafeStorage(() => backing));
    progress.togglePlanTask('m1-cards');
    progress.setPlanStart('foundations', '2026-12-07');
    progress.setPlanStart('harness-engineering', '2027-01-04');
    const dates = () => {
      const state = progress.$state.get();
      return [planStart(state, 'foundations'), planStart(state, 'harness-engineering')];
    };
    expect(dates()).toEqual(['2026-12-07', '2027-01-04']);
    progress.setPlanStart('foundations', undefined);
    expect(dates()).toEqual([undefined, '2027-01-04']);
    progress.setPlanStart('foundations', '2026-12-14');
    progress.setPlanStart('harness-engineering', undefined);
    expect(dates()).toEqual(['2026-12-14', undefined]);
    expect(progress.$state.get().plan.manualChecked).toEqual(['m1-cards']);
  });

  test('setPlanStart ignores text that is not a YYYY-MM-DD date', () => {
    progress.initProgress(createSafeStorage(() => backing));
    progress.setPlanStart('foundations', '7 Dec');
    progress.setPlanStart('harness-engineering', '7 Dec');
    expect(progress.$state.get().plan).toEqual({ manualChecked: [] });
  });

  test('togglePlanTask ticks and unticks a task', () => {
    progress.initProgress(createSafeStorage(() => backing));
    progress.togglePlanTask('w1-drill');
    expect(progress.$state.get().plan.manualChecked).toEqual(['w1-drill']);
    progress.togglePlanTask('w1-drill');
    expect(progress.$state.get().plan.manualChecked).toEqual([]);
  });
});

describe('mock interviews', () => {
  const KNOWN = new Set(['hld-a', 'lld-b']);
  const T0 = '2026-12-08T10:00:00.000Z';
  const T1 = '2026-12-08T10:30:00.000Z';

  test('startMock records an attempt and persists it', () => {
    progress.initProgress(createSafeStorage(() => backing));
    expect(progress.startMock('hld-a', T0, KNOWN)).toBe(true);
    expect(progress.$state.get().mocks).toEqual([{ id: 'hld-a', startedAt: T0, notes: {} }]);
    const saved = JSON.parse(backing.getItem(STATE_KEY) ?? '{}') as { mocks: unknown[] };
    expect(saved.mocks).toHaveLength(1);
  });

  test('startMock is refused while another interview is running', () => {
    progress.initProgress(createSafeStorage(() => backing));
    progress.startMock('hld-a', T0, KNOWN);
    expect(progress.startMock('lld-b', T1, KNOWN)).toBe(false);
    expect(progress.$state.get().mocks).toHaveLength(1);
  });

  test('an unfinished attempt for a removed prompt does not block a new one', () => {
    progress.initProgress(createSafeStorage(() => backing));
    progress.startMock('gone', T0, new Set(['gone']));
    expect(progress.startMock('hld-a', T1, KNOWN)).toBe(true);
    expect(progress.$state.get().mocks.map((m) => m.id)).toEqual(['gone', 'hld-a']);
  });

  test('notes are saved per phase of the matching attempt', () => {
    progress.initProgress(createSafeStorage(() => backing));
    progress.startMock('hld-a', T0, KNOWN);
    progress.saveMockNotes(T0, 'requirements', 'read heavy');
    progress.saveMockNotes(T0, 'estimation', '5M viewers');
    progress.saveMockNotes(T0, 'requirements', 'read heavy, p99 2 s');
    progress.saveMockNotes('2026-01-01T00:00:00.000Z', 'requirements', 'no such attempt');
    expect(progress.$state.get().mocks[0]?.notes).toEqual({
      requirements: 'read heavy, p99 2 s',
      estimation: '5M viewers',
    });
  });

  test('endMock sets the end once; later calls keep the first end time', () => {
    progress.initProgress(createSafeStorage(() => backing));
    progress.startMock('hld-a', T0, KNOWN);
    progress.endMock(T0, T1);
    progress.endMock(T0, '2026-12-08T11:00:00.000Z');
    expect(progress.$state.get().mocks[0]?.endedAt).toBe(T1);
  });

  test('self-score is stored only for a finished attempt', () => {
    progress.initProgress(createSafeStorage(() => backing));
    progress.startMock('hld-a', T0, KNOWN);
    progress.setMockSelfScore(T0, ['r1']);
    expect(progress.$state.get().mocks[0]?.selfScore).toBeUndefined();
    progress.endMock(T0, T1);
    progress.setMockSelfScore(T0, ['r1', 'r3']);
    expect(progress.$state.get().mocks[0]?.selfScore).toEqual(['r1', 'r3']);
  });

  test('discardMock removes only the matching attempt', () => {
    progress.initProgress(createSafeStorage(() => backing));
    progress.startMock('hld-a', T0, KNOWN);
    progress.endMock(T0, T1);
    progress.startMock('lld-b', T1, KNOWN);
    progress.discardMock(T1);
    expect(progress.$state.get().mocks.map((m) => m.startedAt)).toEqual([T0]);
  });
});
