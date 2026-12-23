import type { LldExercise, LldPattern, Mock, Quiz, RubricItem } from '../data/schemas';
import { gradeQ1, rubricScore } from '../islands/quiz/quiz-model';
import { MOCK_MINUTES, formatClock, otherNotes, usedMs, type MockAttempt } from './mock-model';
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
    ...rubric.map(
      (item) =>
        `- [${ticked.has(item.id) ? 'x' : ' '}] ${item.criterion} (${String(item.points)} pt)`,
    ),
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
    ...openQuestion(
      '## Q2 — Production troubleshooting',
      quiz.q2.prompt,
      answers.q2,
      quiz.q2.rubric,
      selfScore.q2,
    ),
    '',
    ...openQuestion(
      '## Q3 — Design decision',
      quiz.q3.prompt,
      answers.q3,
      quiz.q3.rubric,
      selfScore.q3,
    ),
  ];
  return `${lines.join('\n')}\n`;
}

export interface MockReviewInput {
  mock: Mock;
  attempt: MockAttempt;
  url: string;
}

const KIND_LABEL: Record<Mock['kind'], string> = {
  hld: 'System design (HLD)',
  lld: 'Code design (LLD)',
};

function otherNotesMarkdown(notes: { phaseId: string; text: string }[]): string[] {
  if (notes.length === 0) return [];
  return [
    '',
    '### Other notes',
    '',
    'Saved under phases this interview no longer has.',
    ...notes.flatMap(({ phaseId, text }) => ['', `#### ${phaseId}`, '', text]),
  ];
}

/** Markdown for a finished mock interview: prompt, my notes per phase, rubric and follow-ups. */
export function mockReviewMarkdown({ mock, attempt, url }: MockReviewInput): string {
  const { earned, total } = rubricScore(mock.rubric, attempt.selfScore ?? []);
  const ticked = new Set(attempt.selfScore ?? []);
  const lines = [
    `# Mock interview review: ${mock.title}`,
    `Source: ${url}`,
    '',
    `${KIND_LABEL[mock.kind]} mock interview. Time used: ${formatClock(usedMs(attempt))} of ${formatClock(MOCK_MINUTES * 60_000)}.`,
    '',
    'Please grade this like an interviewer: what a strong candidate would have covered, what I missed, and any wrong claims. Then ask me the follow-up questions one at a time.',
    '',
    '## Prompt',
    '',
    mock.prompt.trim(),
    ...(mock.scale ? ['', mock.scale.trim()] : []),
    '',
    '## My notes',
    ...mock.phases.flatMap((phase) => {
      const notes = attempt.notes[phase.id]?.trim();
      return ['', `### ${phase.name} (${String(phase.minutes)} min)`, '', notes || '_No notes_'];
    }),
    ...otherNotesMarkdown(otherNotes(mock.phases, attempt.notes)),
    '',
    '## Rubric (my self-check)',
    '',
    ...mock.rubric.map(
      (item) =>
        `- [${ticked.has(item.id) ? 'x' : ' '}] ${item.criterion} (${String(item.points)} pt)`,
    ),
    '',
    `**Self-score:** ${String(earned)}/${String(total)}`,
    '',
    '## Follow-up questions for you to ask me',
    '',
    ...mock.followUps.map((question, index) => `${String(index + 1)}. ${question}`),
  ];
  return `${lines.join('\n')}\n`;
}

export interface LldReviewInput {
  /** The solution is not needed: the reviewer grades my code against the rubric. */
  exercise: Omit<LldExercise, 'solution'>;
  progress: { draft?: string; selfScore?: string[] } | undefined;
  url: string;
}

const PATTERN_LABEL: Record<LldPattern, string> = {
  adapter: 'Adapter',
  bridge: 'Bridge',
  composite: 'Composite',
  decorator: 'Decorator',
  facade: 'Facade',
  flyweight: 'Flyweight',
  proxy: 'Proxy',
};

/** A code fence longer than any run of backticks inside `code`, so the code cannot close it early. */
function fenced(code: string, lang: string): string {
  const longest = Math.max(0, ...[...code.matchAll(/`+/g)].map((match) => match[0].length));
  const fence = '`'.repeat(Math.max(3, longest + 1));
  return `${fence}${lang}\n${code}\n${fence}`;
}

/** Markdown for a Lesson 9 code exercise: prompt, my code, rubric and follow-ups, ready to paste to Claude. */
export function lldReviewMarkdown({ exercise, progress, url }: LldReviewInput): string {
  const checked = progress?.selfScore ?? [];
  const ticked = new Set(checked);
  const { earned, total } = rubricScore(exercise.rubric, checked);
  const draft = progress?.draft?.trimEnd() ?? '';
  let answer = fenced(draft, 'ts');
  if (draft.trim() === '') answer = '_No answer yet_';
  else if (draft.trim() === exercise.starter.trim())
    answer = '_No answer yet: the starter code is unchanged._';

  const lines = [
    `# Code design exercise review: ${exercise.title}`,
    `Source: ${url}`,
    '',
    `Pattern: ${PATTERN_LABEL[exercise.pattern]}`,
    '',
    'Please review my TypeScript like a senior interviewer: does it apply the pattern correctly, is it type-safe, what breaks at the edges, and what would a strong candidate add? Then ask me the follow-up questions one at a time.',
    '',
    '## Prompt',
    '',
    exercise.prompt.trim(),
    '',
    '## My answer',
    '',
    answer,
    '',
    '## Rubric (my self-check)',
    '',
    ...exercise.rubric.map(
      (item) =>
        `- [${ticked.has(item.id) ? 'x' : ' '}] ${item.criterion} (${String(item.points)} pt)`,
    ),
    '',
    `**Self-score:** ${String(earned)}/${String(total)}`,
    '',
    '## Follow-up questions for you to ask me',
    '',
    ...exercise.followUps.map((question, index) => `${String(index + 1)}. ${question}`),
  ];
  return `${lines.join('\n')}\n`;
}
