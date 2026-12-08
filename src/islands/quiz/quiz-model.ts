import type { OptionId, Quiz, RubricItem } from '../../data/schemas';
import type { Answers, SubmittedAnswers } from '../../lib/state-schema';

/** Quiz plus HTML rendered at build time through the glossary pipeline. */
export type RenderedQuiz = Quiz & {
  html: {
    q1Prompt: string;
    options: Record<OptionId, { text: string; why: string }>;
    q2Prompt: string;
    q2Model: string;
    q2Rubric: Record<string, string>;
    q3Prompt: string;
    q3Model: string;
    q3Rubric: Record<string, string>;
  };
};

export function missingAnswers(answers: Answers): string[] {
  const missing: string[] = [];
  if (!answers.q1) missing.push('Q1');
  if (!answers.q2?.trim()) missing.push('Q2');
  if (!answers.q3?.trim()) missing.push('Q3');
  return missing;
}

export function canSubmit(answers: Answers): answers is SubmittedAnswers {
  return missingAnswers(answers).length === 0;
}

export function gradeQ1(quiz: Quiz, choice: OptionId): { correct: boolean; correctId: OptionId } {
  const correct = quiz.q1.options.find((option) => option.correct);
  if (!correct) throw new Error(`Quiz ${quiz.lesson} has no correct Q1 option`);
  return { correct: correct.id === choice, correctId: correct.id };
}

export function rubricScore(
  rubric: readonly RubricItem[],
  checked: readonly string[],
): { earned: number; total: number } {
  const ticked = new Set(checked);
  return {
    earned: rubric
      .filter((item) => ticked.has(item.id))
      .reduce((sum, item) => sum + item.points, 0),
    total: rubric.reduce((sum, item) => sum + item.points, 0),
  };
}
