import { describe, expect, test } from 'vitest';
import { LessonFrontmatterSchema, QuizSchema } from './schemas';

const validQuiz = {
  lesson: 'client-server-request-lifecycle',
  q1: {
    prompt: 'Pick one',
    options: [
      { id: 'A', text: 'a', correct: false, why: 'no' },
      { id: 'B', text: 'b', correct: true, why: 'yes' },
      { id: 'C', text: 'c', correct: false, why: 'no' },
      { id: 'D', text: 'd', correct: false, why: 'no' },
    ],
  },
  q2: {
    prompt: 'Why?',
    modelAnswer: 'Because.',
    rubric: [
      { id: 'a', criterion: 'one', points: 1 },
      { id: 'b', criterion: 'two', points: 1 },
      { id: 'c', criterion: 'three', points: 2 },
    ],
  },
  q3: {
    prompt: 'How?',
    modelAnswer: 'Like so.',
    rubric: [
      { id: 'a', criterion: 'one', points: 1 },
      { id: 'b', criterion: 'two', points: 1 },
      { id: 'c', criterion: 'three', points: 1 },
    ],
  },
};

const validFrontmatter = {
  summary: 'What happens between a click and a response.',
  milestone: 'Narrate click to response.',
  minutes: 45,
  cheatsheet: { bullets: ['one', 'two', 'three'], sayAloud: 'Say this.' },
  sources: [
    {
      id: 'rfc9110',
      title: 'HTTP Semantics',
      url: 'https://www.rfc-editor.org/rfc/rfc9110',
      publisher: 'IETF',
      kind: 'rfc',
    },
  ],
};

describe('QuizSchema', () => {
  test('accepts a valid quiz', () => {
    expect(QuizSchema.safeParse(validQuiz).success).toBe(true);
  });

  test('rejects two correct options', () => {
    const quiz = structuredClone(validQuiz);
    quiz.q1.options[0] = { id: 'A', text: 'a', correct: true, why: 'no' };
    expect(QuizSchema.safeParse(quiz).success).toBe(false);
  });

  test('rejects three options', () => {
    const quiz = structuredClone(validQuiz);
    quiz.q1.options = quiz.q1.options.slice(0, 3);
    expect(QuizSchema.safeParse(quiz).success).toBe(false);
  });

  test('rejects option ids out of A–D order', () => {
    const quiz = structuredClone(validQuiz);
    quiz.q1.options[3] = { id: 'A', text: 'd', correct: false, why: 'no' };
    expect(QuizSchema.safeParse(quiz).success).toBe(false);
  });

  test('rejects a rubric with two items', () => {
    const quiz = structuredClone(validQuiz);
    quiz.q2.rubric = quiz.q2.rubric.slice(0, 2);
    expect(QuizSchema.safeParse(quiz).success).toBe(false);
  });
});

describe('LessonFrontmatterSchema', () => {
  test('accepts valid frontmatter and fills defaults', () => {
    const parsed = LessonFrontmatterSchema.parse(validFrontmatter);
    expect(parsed.widgets).toEqual([]);
    expect(parsed.related).toEqual([]);
  });

  test('rejects five cheat-sheet bullets', () => {
    const fm = structuredClone(validFrontmatter);
    fm.cheatsheet.bullets = ['1', '2', '3', '4', '5'];
    expect(LessonFrontmatterSchema.safeParse(fm).success).toBe(false);
  });

  test('rejects duplicate source ids', () => {
    const fm = structuredClone(validFrontmatter);
    fm.sources = [...fm.sources, ...fm.sources];
    expect(LessonFrontmatterSchema.safeParse(fm).success).toBe(false);
  });

  test('rejects a summary over 160 characters', () => {
    const fm = { ...structuredClone(validFrontmatter), summary: 'x'.repeat(161) };
    expect(LessonFrontmatterSchema.safeParse(fm).success).toBe(false);
  });
});
