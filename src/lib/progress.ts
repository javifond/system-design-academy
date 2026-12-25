import { atom, type ReadableAtom, type WritableAtom } from 'nanostores';
import {
  getCourse,
  lessonBySlug,
  type CourseSlug,
  type CurriculumLesson,
  type WeekNumber,
} from '../data/curriculum';
import { activeAttempt, type MockAttempt } from './mock-model';
import { schedule, type Grade } from './srs';
import { createSafeStorage, type SafeStorage } from './storage';
import {
  STATE_KEY,
  defaultState,
  parseStored,
  type AppState,
  type Answers,
  type Settings,
  type SubmittedAnswers,
} from './state-schema';

interface ProgressSingleton {
  state: WritableAtom<AppState>;
  persistent: WritableAtom<boolean>;
  notice: WritableAtom<string | null>;
  initialised: boolean;
  lastWritten: string | null;
}

// Islands and vanilla scripts may be bundled into separate chunks; a globalThis singleton
// guarantees they all share one store on a page.
const holder = globalThis as { __sdaProgress?: ProgressSingleton };
const store: ProgressSingleton = (holder.__sdaProgress ??= {
  state: atom(defaultState()),
  persistent: atom(true),
  notice: atom(null),
  initialised: false,
  lastWritten: null,
});

export const $state: WritableAtom<AppState> = store.state;
export const $persistent: ReadableAtom<boolean> = store.persistent;
export const $notice: ReadableAtom<string | null> = store.notice;

export const CORRUPT_NOTICE =
  'Your saved progress was unreadable, so it has been reset. A backup copy was kept in this browser.';

export function initProgress(storage: SafeStorage = createSafeStorage()): void {
  if (store.initialised) return;
  store.initialised = true;

  const raw = storage.get(STATE_KEY);
  const { state, corrupt } = parseStored(raw);
  if (corrupt && raw !== null) {
    storage.set(`${STATE_KEY}:corrupt:${new Date().toISOString()}`, raw);
    store.notice.set(CORRUPT_NOTICE);
  }
  store.state.set(state);
  if (corrupt) {
    store.lastWritten = JSON.stringify(state);
    storage.set(STATE_KEY, store.lastWritten);
  }
  store.persistent.set(storage.persistent);

  store.state.listen((next) => {
    const json = JSON.stringify(next);
    if (json === store.lastWritten) return;
    store.lastWritten = json;
    storage.set(STATE_KEY, json);
    store.persistent.set(storage.persistent);
  });

  if (typeof window !== 'undefined') {
    // A page restored from the back/forward cache missed changes made by other pages in this tab
    // (no storage event reaches it). Re-read before anything here writes the stale copy back.
    window.addEventListener('pageshow', (event) => {
      if (!event.persisted) return;
      const parsed = parseStored(storage.get(STATE_KEY));
      if (parsed.corrupt) return;
      store.lastWritten = JSON.stringify(parsed.state);
      store.state.set(parsed.state);
    });
    window.addEventListener('storage', (event) => {
      const { key, newValue } = event;
      if (key !== STATE_KEY || newValue === null) return;
      const parsed = parseStored(newValue);
      if (parsed.corrupt) return;
      store.lastWritten = JSON.stringify(parsed.state);
      store.state.set(parsed.state);
    });
  }
}

export function dismissNotice(): void {
  store.notice.set(null);
}

// ---- selectors ----

export function isSubmitted(state: AppState, slug: string): boolean {
  return state.lessons[slug]?.submitted !== undefined;
}

/**
 * Every lesson is open, so that a reader can start anywhere. In strict order, each course opens at
 * its own first lesson, and after that a lesson needs the one before it.
 */
export function isUnlocked(state: AppState, slug: string): boolean {
  const lesson = lessonBySlug(slug);
  if (!lesson) return false;
  if (!state.settings.strictOrder || lesson.number === 1) return true;
  const previous = getCourse(lesson.course).lessons[lesson.number - 2];
  return previous !== undefined && isSubmitted(state, previous.slug);
}

export function nextLessonSlug(state: AppState, course: CourseSlug): string | undefined {
  return getCourse(course).lessons.find((l) => !isSubmitted(state, l.slug))?.slug;
}

export interface Completion {
  done: number;
  total: number;
}

function completion(state: AppState, lessons: readonly CurriculumLesson[]): Completion {
  return { done: lessons.filter((l) => isSubmitted(state, l.slug)).length, total: lessons.length };
}

export function courseCompletion(state: AppState, course: CourseSlug): Completion {
  return completion(state, getCourse(course).lessons);
}

export function weekCompletion(state: AppState, course: CourseSlug, week: WeekNumber): Completion {
  return completion(
    state,
    getCourse(course).lessons.filter((l) => l.week === week),
  );
}

// ---- mutations ----

function update(recipe: (state: AppState) => AppState): void {
  $state.set(recipe($state.get()));
}

export function saveDraft(slug: string, answers: Answers): void {
  update((s) => {
    const lesson = s.lessons[slug];
    if (lesson?.submitted) return s;
    return { ...s, lessons: { ...s.lessons, [slug]: { ...lesson, draft: answers } } };
  });
}

export function submitQuiz(slug: string, answers: SubmittedAnswers, at: Date = new Date()): void {
  update((s) => {
    if (s.lessons[slug]?.submitted) return s;
    const submitted = { at: at.toISOString(), answers, selfScore: { q2: [], q3: [] } };
    return { ...s, lessons: { ...s.lessons, [slug]: { submitted } } };
  });
}

export function setSelfScore(slug: string, question: 'q2' | 'q3', rubricIds: string[]): void {
  update((s) => {
    const submitted = s.lessons[slug]?.submitted;
    if (!submitted) return s;
    const selfScore = { ...submitted.selfScore, [question]: [...rubricIds] };
    return { ...s, lessons: { ...s.lessons, [slug]: { submitted: { ...submitted, selfScore } } } };
  });
}

export function reviewCard(cardId: string, grade: Grade, today: string): void {
  update((s) => ({
    ...s,
    cards: { ...s.cards, [cardId]: schedule(s.cards[cardId], grade, today) },
  }));
}

/** Sets a course plan's first day (YYYY-MM-DD), or clears it with undefined. Other text is ignored. */
export function setPlanStart(course: CourseSlug, date: string | undefined): void {
  if (date !== undefined && !/^\d{4}-\d{2}-\d{2}$/.test(date)) return;
  update((s) => {
    const { startDate, startDates, ...plan } = s.plan;
    const first = course === 'foundations' ? date : startDate;
    const others = { ...startDates };
    if (course !== 'foundations') {
      if (date === undefined) Reflect.deleteProperty(others, course);
      else others[course] = date;
    }
    return {
      ...s,
      plan: {
        ...plan,
        ...(first !== undefined && { startDate: first }),
        ...(Object.keys(others).length > 0 && { startDates: others }),
      },
    };
  });
}

export function togglePlanTask(id: string): void {
  update((s) => {
    const checked = s.plan.manualChecked.includes(id)
      ? s.plan.manualChecked.filter((other) => other !== id)
      : [...s.plan.manualChecked, id];
    return { ...s, plan: { ...s.plan, manualChecked: checked } };
  });
}

/**
 * Starts a mock interview. Refused (false) while another interview for a known prompt is
 * running: one interview at a time, in every tab.
 */
export function startMock(id: string, nowIso: string, knownIds: ReadonlySet<string>): boolean {
  if (activeAttempt($state.get().mocks, knownIds)) return false;
  update((s) => ({ ...s, mocks: [...s.mocks, { id, startedAt: nowIso, notes: {} }] }));
  return true;
}

function updateAttempt(startedAt: string, recipe: (attempt: MockAttempt) => MockAttempt): void {
  update((s) => {
    if (!s.mocks.some((m) => m.startedAt === startedAt)) return s;
    return { ...s, mocks: s.mocks.map((m) => (m.startedAt === startedAt ? recipe(m) : m)) };
  });
}

export function saveMockNotes(startedAt: string, phaseId: string, text: string): void {
  updateAttempt(startedAt, (m) => ({ ...m, notes: { ...m.notes, [phaseId]: text } }));
}

/** Ends an interview; the first end time is kept. */
export function endMock(startedAt: string, nowIso: string): void {
  updateAttempt(startedAt, (m) => (m.endedAt === undefined ? { ...m, endedAt: nowIso } : m));
}

/** Rubric ticks for a finished interview; ignored while it is running. */
export function setMockSelfScore(startedAt: string, rubricIds: string[]): void {
  updateAttempt(startedAt, (m) =>
    m.endedAt === undefined ? m : { ...m, selfScore: [...rubricIds] },
  );
}

export function discardMock(startedAt: string): void {
  update((s) => ({ ...s, mocks: s.mocks.filter((m) => m.startedAt !== startedAt) }));
}

/** Saves the learner's code for a Lesson 9 exercise; any self-score is kept. */
export function saveLldDraft(id: string, text: string, nowIso: string): void {
  update((s) => ({
    ...s,
    lld: { ...s.lld, [id]: { ...s.lld[id], draft: text, updatedAt: nowIso } },
  }));
}

/** Rubric ticks for a Lesson 9 exercise; the draft is kept. */
export function setLldSelfScore(id: string, rubricIds: string[]): void {
  update((s) => ({ ...s, lld: { ...s.lld, [id]: { ...s.lld[id], selfScore: [...rubricIds] } } }));
}

export function updateSettings(patch: Partial<Settings>): void {
  update((s) => ({ ...s, settings: { ...s.settings, ...patch } }));
}

export function replaceState(next: AppState): void {
  $state.set(next);
}

export function resetState(): void {
  $state.set(defaultState());
}
