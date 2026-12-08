import { expect, test } from 'vitest';
import { TEST_QUIZ } from '../../lib/test-quiz';
import { canSubmit, gradeQ1, missingAnswers, rubricScore } from './quiz-model';

test('canSubmit needs Q1 chosen and non-blank Q2 and Q3', () => {
  expect(canSubmit({ q1: 'B', q2: ' ', q3: 'x' })).toBe(false);
  expect(canSubmit({ q2: 'y', q3: 'x' })).toBe(false);
  expect(canSubmit({ q1: 'B', q2: 'y', q3: 'x' })).toBe(true);
});

test('missingAnswers lists what blocks submission', () => {
  expect(missingAnswers({ q2: 'y' })).toEqual(['Q1', 'Q3']);
  expect(missingAnswers({ q1: 'A', q2: 'y', q3: 'z' })).toEqual([]);
});

test('gradeQ1 reports correctness and the correct option', () => {
  expect(gradeQ1(TEST_QUIZ, 'B')).toEqual({ correct: true, correctId: 'B' });
  expect(gradeQ1(TEST_QUIZ, 'A')).toEqual({ correct: false, correctId: 'B' });
});

test('rubricScore sums checked points and ignores unknown ids', () => {
  expect(rubricScore(TEST_QUIZ.q2.rubric, ['one', 'zzz'])).toEqual({ earned: 2, total: 4 });
  expect(rubricScore(TEST_QUIZ.q3.rubric, [])).toEqual({ earned: 0, total: 3 });
});
