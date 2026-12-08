import { addDays } from './dates';

// SM-2 (P. Wozniak, 1990). Grades map to SM-2 quality: Again 1, Hard 3, Good 4, Easy 5.

export type Grade = 'again' | 'hard' | 'good' | 'easy';

export interface CardState {
  /** Ease factor, at least 1.3. */
  ef: number;
  /** Days until the next review. */
  interval: number;
  /** Successful reviews in a row. */
  reps: number;
  /** Local calendar date of the next review, YYYY-MM-DD. */
  due: string;
}

export const GRADES: readonly Grade[] = ['again', 'hard', 'good', 'easy'];

const QUALITY: Record<Grade, number> = { again: 1, hard: 3, good: 4, easy: 5 };
const INITIAL_EF = 2.5;
const MIN_EF = 1.3;

function usable(card: CardState | undefined): card is CardState {
  return (
    card !== undefined &&
    Number.isFinite(card.ef) &&
    card.ef >= MIN_EF &&
    Number.isInteger(card.reps) &&
    card.reps >= 0 &&
    Number.isFinite(card.interval) &&
    card.interval >= 1
  );
}

function nextEf(ef: number, quality: number): number {
  const miss = 5 - quality;
  const next = ef + (0.1 - miss * (0.08 + miss * 0.02));
  return Math.max(MIN_EF, Math.round(next * 100) / 100);
}

function nextInterval(prev: CardState | undefined, grade: Grade): Omit<CardState, 'due'> {
  const card = usable(prev) ? prev : undefined;
  const ef = card?.ef ?? INITIAL_EF;
  const quality = QUALITY[grade];
  // Below 3 the item starts again from the first interval, keeping its ease factor.
  if (quality < 3) return { ef, interval: 1, reps: 0 };
  const newEf = nextEf(ef, quality);
  const reps = (card?.reps ?? 0) + 1;
  const interval = reps === 1 ? 1 : reps === 2 ? 6 : Math.ceil((card?.interval ?? 6) * newEf);
  return { ef: newEf, interval, reps };
}

/** The card's next state after a review graded `grade` on local date `today`. */
export function schedule(prev: CardState | undefined, grade: Grade, today: string): CardState {
  const next = nextInterval(prev, grade);
  return { ...next, due: addDays(today, next.interval) };
}

/** Days until the next review for each grade, for labelling the buttons. */
export function previewIntervals(prev: CardState | undefined): Record<Grade, number> {
  return {
    again: nextInterval(prev, 'again').interval,
    hard: nextInterval(prev, 'hard').interval,
    good: nextInterval(prev, 'good').interval,
    easy: nextInterval(prev, 'easy').interval,
  };
}
