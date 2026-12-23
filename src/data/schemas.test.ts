import { describe, expect, test } from 'vitest';
import { LessonFrontmatterSchema, MockSchema, QuizSchema } from './schemas';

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

  test('rejects seven cheat-sheet bullets', () => {
    const fm = structuredClone(validFrontmatter);
    fm.cheatsheet.bullets = ['1', '2', '3', '4', '5', '6', '7'];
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

describe('MockSchema', () => {
  const phases = [
    { id: 'requirements', name: 'Requirements', minutes: 5, guidance: 'Ask.' },
    { id: 'design', name: 'Design', minutes: 40, guidance: 'Draw.' },
  ];
  const rubric = ['a', 'b', 'c', 'd'].map((id) => ({ id, criterion: id, points: 1 }));
  const valid = {
    id: 'hld-x',
    kind: 'hld',
    title: 'Design X',
    prompt: 'Design X.',
    bestAfterWeek: 2,
    phases,
    rubric,
    followUps: ['one', 'two', 'three'],
  };

  test('accepts phases that add up to 45 minutes', () => {
    expect(MockSchema.safeParse(valid).success).toBe(true);
  });

  test('rejects phases that do not add up to 45 minutes', () => {
    const bad = { ...valid, phases: [{ ...phases[0], minutes: 10 }, phases[1]] };
    expect(MockSchema.safeParse(bad).success).toBe(false);
  });

  test('rejects duplicate phase ids and duplicate rubric ids', () => {
    expect(
      MockSchema.safeParse({ ...valid, phases: [phases[0], { ...phases[1], id: 'requirements' }] })
        .success,
    ).toBe(false);
    expect(
      MockSchema.safeParse({ ...valid, rubric: [...rubric.slice(0, 3), { ...rubric[0] }] }).success,
    ).toBe(false);
  });

  test('needs at least four rubric items and three follow-ups', () => {
    expect(MockSchema.safeParse({ ...valid, rubric: rubric.slice(0, 3) }).success).toBe(false);
    expect(MockSchema.safeParse({ ...valid, followUps: ['one', 'two'] }).success).toBe(false);
  });
});
