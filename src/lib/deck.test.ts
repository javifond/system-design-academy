import { describe, expect, test } from 'vitest';
import { LESSONS } from '../data/curriculum';
import { cardsForState, dueQueue, nextDueDate, type DeckCard } from './deck';
import { defaultState, type AppState } from './state-schema';

const [L1, L2] = LESSONS.map((l) => l.slug) as [string, string];
const TODAY = '2026-12-08';

const card = (id: string, lesson = L1): DeckCard => ({
  id,
  lesson,
  front: `<p>${id}?</p>`,
  back: '<p>a</p>',
  kind: 'concept',
});
const record = (due: string) => ({ ef: 2.5, interval: 1, reps: 1, due });

function submitted(...slugs: string[]): AppState {
  const state = defaultState();
  for (const slug of slugs) {
    state.lessons[slug] = {
      submitted: {
        at: '2026-12-01T10:00:00.000Z',
        answers: { q1: 'B', q2: 'x', q3: 'y' },
        selfScore: { q2: [], q3: [] },
      },
    };
  }
  return state;
}

describe('deck', () => {
  test('only cards from lessons whose quiz is submitted are in the deck', () => {
    const all = [card('a', L1), card('b', L2)];
    expect(cardsForState(all, defaultState())).toEqual([]);
    expect(cardsForState(all, submitted(L1)).map((c) => c.id)).toEqual(['a']);
  });

  test('an open lesson does not add its cards: they still need a submitted quiz', () => {
    const state = defaultState();
    state.settings.skipLock = true;
    expect(cardsForState([card('a')], state)).toEqual([]);
  });

  test('due cards are those with a due date today or earlier, oldest first; cards never seen are new', () => {
    const cards = [card('a'), card('b'), card('c'), card('d')];
    const records = { a: record('2026-12-09'), b: record(TODAY), c: record('2026-12-01') };
    const queue = dueQueue(cards, records, TODAY);
    expect(queue.due.map((c) => c.id)).toEqual(['c', 'b']);
    expect(queue.fresh.map((c) => c.id)).toEqual(['d']);
  });

  test('records for cards that no longer exist are ignored', () => {
    const queue = dueQueue([card('a')], { gone: record('2026-01-01') }, TODAY);
    expect(queue.due).toEqual([]);
    expect(queue.fresh.map((c) => c.id)).toEqual(['a']);
    expect(nextDueDate([card('a')], { gone: record('2027-01-01') }, TODAY)).toBeUndefined();
  });

  test('nextDueDate is the earliest due date after today', () => {
    const records = { a: record('2026-12-20'), b: record('2026-12-10'), c: record(TODAY) };
    expect(nextDueDate([card('a'), card('b'), card('c')], records, TODAY)).toBe('2026-12-10');
  });
});
