import { describe, expect, test } from 'vitest';
import { previewIntervals, schedule, type CardState, type Grade } from './srs';

const TODAY = '2026-12-08';

function run(grades: Grade[]): CardState {
  let card: CardState | undefined;
  for (const grade of grades) card = schedule(card, grade, TODAY);
  if (!card) throw new Error('no grades');
  return card;
}

describe('SM-2 scheduling', () => {
  test('a new card answered Good three times is due in 1, then 6, then 15 days', () => {
    const first = schedule(undefined, 'good', TODAY);
    expect(first).toEqual({ ef: 2.5, interval: 1, reps: 1, due: '2026-12-09' });
    const second = schedule(first, 'good', TODAY);
    expect(second.interval).toBe(6);
    expect(second.due).toBe('2026-12-14');
    expect(schedule(second, 'good', TODAY).interval).toBe(15);
  });

  test('Easy raises the ease factor by 0.1 and Hard lowers it by 0.14', () => {
    expect(run(['easy']).ef).toBeCloseTo(2.6);
    expect(run(['hard']).ef).toBeCloseTo(2.36);
  });

  test('Again restarts the repetitions without changing the ease factor', () => {
    const learned = run(['good', 'good', 'easy']);
    const lapsed = schedule(learned, 'again', TODAY);
    expect(lapsed).toEqual({ ef: learned.ef, interval: 1, reps: 0, due: '2026-12-09' });
  });

  test('the ease factor never drops below 1.3', () => {
    expect(run(Array.from({ length: 10 }, (): Grade => 'hard')).ef).toBe(1.3);
  });

  test('intervals after the second repetition round up to whole days', () => {
    const card = run(['hard', 'hard']); // ef 2.22, interval 6
    expect(schedule(card, 'hard', TODAY).interval).toBe(Math.ceil(6 * (2.22 - 0.14)));
  });

  test('a stored card with corrupt numbers is treated as new', () => {
    const corrupt = { ef: Number.NaN, interval: -4, reps: 2, due: TODAY };
    expect(schedule(corrupt, 'good', TODAY)).toEqual({
      ef: 2.5,
      interval: 1,
      reps: 1,
      due: '2026-12-09',
    });
  });

  test('previewIntervals shows the days each grade would schedule', () => {
    expect(previewIntervals(undefined)).toEqual({ again: 1, hard: 1, good: 1, easy: 1 });
    const second = run(['good', 'good']);
    expect(previewIntervals(second)).toEqual({ again: 1, hard: 15, good: 15, easy: 16 });
  });
});
