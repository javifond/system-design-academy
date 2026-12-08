import type { Quiz, RubricItem } from '../data/schemas';
import { gradeQ1, rubricScore } from '../islands/quiz/quiz-model';
import type { SubmittedAnswers } from './state-schema';

export interface QuizReviewInput {
  lessonTitle: string;
  lessonUrl: string;
  quiz: Quiz;
  answers: SubmittedAnswers;
  selfScore: { q2: string[]; q3: string[] };
}

function openQuestion(
  heading: string,
  prompt: string,
  answer: string,
  rubric: readonly RubricItem[],
  checked: readonly string[],
): string[] {
  const ticked = new Set(checked);
  const { earned, total } = rubricScore(rubric, checked);
  return [
    heading,
    '',
    prompt,
    '',
    '**My answer:**',
    '',
    answer.trim(),
    '',
    '**Rubric (my self-check):**',
    '',
    ...rubric.map((item) => `- [${ticked.has(item.id) ? 'x' : ' '}] ${item.criterion} (${String(item.points)} pt)`),
    '',
    `**Self-score:** ${String(earned)}/${String(total)}`,
  ];
}

/** Markdown for "Copy for review": questions, my answers and the rubric, ready to paste to Claude. */
export function quizReviewMarkdown(input: QuizReviewInput): string {
  const { quiz, answers, selfScore } = input;
  const chosen = quiz.q1.options.find((option) => option.id === answers.q1);
  const grade = gradeQ1(quiz, answers.q1);
  const verdict = grade.correct ? '✅ correct' : `❌ incorrect; correct is ${grade.correctId}`;

  const lines = [
    `# Review request: ${input.lessonTitle}`,
    `Source: ${input.lessonUrl}`,
    '',
    'Please grade my answers against the rubric. Point out gaps, wrong claims and what a strong candidate would add.',
    '',
    '## Q1 — Trade-offs (multiple choice)',
    '',
    quiz.q1.prompt,
    '',
    ...quiz.q1.options.map((option) => `- ${option.id}) ${option.text}`),
    '',
    `**My answer:** ${answers.q1}) ${chosen?.text ?? ''} — ${verdict}`,
    '',
    ...openQuestion('## Q2 — Production troubleshooting', quiz.q2.prompt, answers.q2, quiz.q2.rubric, selfScore.q2),
    '',
    ...openQuestion('## Q3 — Design decision', quiz.q3.prompt, answers.q3, quiz.q3.rubric, selfScore.q3),
  ];
  return `${lines.join('\n')}\n`;
}
