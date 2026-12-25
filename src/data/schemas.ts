import { z } from 'astro/zod';
import { MOCK_TOTAL_MINUTES, OPTION_IDS } from './constants';
import { COURSE_SLUGS } from './curriculum';

export { MOCK_TOTAL_MINUTES };

const hasUniqueIds = (items: readonly { id: string }[]): boolean =>
  new Set(items.map((item) => item.id)).size === items.length;

export const SourceSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  url: z.url(),
  publisher: z.string().min(1),
  kind: z.enum(['rfc', 'spec', 'official-docs', 'eng-blog', 'paper', 'book']),
});

export const CheatsheetNumberSchema = z.object({
  label: z.string().min(1),
  value: z.string().min(1),
  illustrative: z.boolean(),
  sourceId: z.string().optional(),
});

export const LessonFrontmatterSchema = z.object({
  summary: z.string().min(1).max(160),
  milestone: z.string().min(1),
  minutes: z.number().int().positive(),
  cheatsheet: z.object({
    bullets: z.array(z.string().min(1)).min(3).max(6),
    sayAloud: z.string().min(1),
  }),
  numbers: z.array(CheatsheetNumberSchema).default([]),
  sources: z
    .array(SourceSchema)
    .min(1)
    .refine(hasUniqueIds, { error: 'Source ids must be unique' }),
  widgets: z.array(z.string()).default([]),
  related: z.array(z.string()).default([]),
});

export const GlossaryEntrySchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  term: z.string().min(1),
  expansion: z.string().optional(),
  short: z.string().min(1).max(140),
  definition: z.string().min(1),
  lesson: z.string().min(1),
  aliases: z.array(z.string()).default([]),
  seeAlso: z.array(z.string()).default([]),
});

export const OptionIdSchema = z.enum(OPTION_IDS);

export const QuizOptionSchema = z.object({
  id: OptionIdSchema,
  text: z.string().min(1),
  correct: z.boolean(),
  why: z.string().min(1),
});

export const RubricItemSchema = z.object({
  id: z.string().min(1),
  criterion: z.string().min(1),
  points: z.number().int().min(1),
});

const OpenQuestionSchema = z.object({
  prompt: z.string().min(1),
  modelAnswer: z.string().min(1),
  rubric: z
    .array(RubricItemSchema)
    .min(3)
    .refine(hasUniqueIds, { error: 'Rubric ids must be unique' }),
});

export const QuizSchema = z.object({
  lesson: z.string().min(1),
  q1: z.object({
    prompt: z.string().min(1),
    options: z
      .array(QuizOptionSchema)
      .length(4)
      .refine((opts) => opts.map((o) => o.id).join('') === 'ABCD', {
        error: 'Options must be A, B, C, D in order',
      })
      .refine((opts) => opts.filter((o) => o.correct).length === 1, {
        error: 'Exactly one option must be correct',
      }),
  }),
  q2: OpenQuestionSchema,
  q3: OpenQuestionSchema,
});

export const FlashcardSchema = z.object({
  id: z.string().min(1),
  lesson: z.string().min(1),
  front: z.string().min(1),
  back: z.string().min(1),
  kind: z.enum(['concept', 'number', 'trade-off']),
});

export const PlanTaskSchema = z.object({
  /**
   * The course's letter (m: foundations, h: harness engineering, s: application security,
   * d: testing and deployment, o: debugging and observability, p: performance and FinOps,
   * a: security testing, for assurance), the week, then a name.
   */
  id: z.string().regex(/^[mhsdopa][1-3]-[a-z0-9-]+$/),
  course: z.enum(COURSE_SLUGS),
  week: z.number().int().min(1).max(3),
  /** Day of the week, 1–7; lessons take days 1, 3 and 5. */
  day: z.number().int().min(1).max(7),
  /** Markdown, rendered at build. */
  title: z.string().min(1),
  /** What the task links to: a lesson of its course, one of the course's pages, or the shared deck. */
  link: z.union([
    z.strictObject({ lesson: z.string().min(1) }),
    z.strictObject({ page: z.enum(['flashcards', 'cheatsheet', 'mock']) }),
  ]),
});

export const MockPhaseSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  name: z.string().min(1),
  minutes: z.number().int().min(1),
  /** Markdown, rendered at build. */
  guidance: z.string().min(1),
});

export const MockSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  kind: z.enum(['hld', 'lld']),
  title: z.string().min(1),
  /** Markdown, rendered at build. */
  prompt: z.string().min(1),
  /** Markdown note on the scale figures, e.g. that they are hypothetical. */
  scale: z.string().min(1).optional(),
  bestAfterWeek: z.number().int().min(1).max(3),
  phases: z
    .array(MockPhaseSchema)
    .min(1)
    .refine(hasUniqueIds, { error: 'Phase ids must be unique' })
    .refine((phases) => phases.reduce((sum, p) => sum + p.minutes, 0) === MOCK_TOTAL_MINUTES, {
      error: `Phases must add up to ${String(MOCK_TOTAL_MINUTES)} minutes`,
    }),
  rubric: z
    .array(RubricItemSchema)
    .min(4)
    .refine(hasUniqueIds, { error: 'Rubric ids must be unique' }),
  /** Markdown; questions an interviewer would ask next. */
  followUps: z.array(z.string().min(1)).min(3),
});

/** The seven structural patterns a Lesson 9 code exercise can practise. */
export const LldPatternSchema = z.enum([
  'adapter',
  'bridge',
  'composite',
  'decorator',
  'facade',
  'flyweight',
  'proxy',
]);

export const LldExerciseSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  title: z.string().min(1),
  pattern: LldPatternSchema,
  /** Markdown, rendered at build. */
  prompt: z.string().min(1),
  /** TypeScript source of `src/data/lld/<id>.starter.ts`, imported with `?raw`. */
  starter: z.string().min(1),
  /** TypeScript source of `src/data/lld/<id>.solution.ts`, imported with `?raw`. */
  solution: z.string().min(1),
  rubric: z
    .array(RubricItemSchema)
    .min(4)
    .refine(hasUniqueIds, { error: 'Rubric ids must be unique' }),
  /** Markdown; questions a reviewer would ask next. */
  followUps: z.array(z.string().min(1)).min(2),
});

export const LldExercisesSchema = z
  .array(LldExerciseSchema)
  .refine(hasUniqueIds, { error: 'Exercise ids must be unique' });

export type Source = z.infer<typeof SourceSchema>;
export type CheatsheetNumber = z.infer<typeof CheatsheetNumberSchema>;
export type LessonFrontmatter = z.infer<typeof LessonFrontmatterSchema>;
export type GlossaryEntry = z.infer<typeof GlossaryEntrySchema>;
export type OptionId = z.infer<typeof OptionIdSchema>;
export type QuizOption = z.infer<typeof QuizOptionSchema>;
export type RubricItem = z.infer<typeof RubricItemSchema>;
export type Quiz = z.infer<typeof QuizSchema>;
export type Flashcard = z.infer<typeof FlashcardSchema>;
export type PlanTask = z.infer<typeof PlanTaskSchema>;
export type MockPhase = z.infer<typeof MockPhaseSchema>;
export type Mock = z.infer<typeof MockSchema>;
export type LldPattern = z.infer<typeof LldPatternSchema>;
export type LldExercise = z.infer<typeof LldExerciseSchema>;
