// zod/mini, not the full zod: this module runs on every page (the progress store validates saved
// progress before anything trusts it), and the mini build tree-shakes to what these schemas use.
import * as z from 'zod/mini';
import { OPTION_IDS } from '../data/constants';
import type { CourseSlug } from '../data/curriculum';

export const STATE_KEY = 'sda:v1';

const OptionIdSchema = z.enum(OPTION_IDS);

const AnswersSchema = z.object({
  q1: z.optional(OptionIdSchema),
  q2: z.optional(z.string()),
  q3: z.optional(z.string()),
});

const SubmittedAnswersSchema = z.object({
  q1: OptionIdSchema,
  q2: z.string(),
  q3: z.string(),
});

const LessonProgressSchema = z.object({
  draft: z.optional(AnswersSchema),
  submitted: z.optional(
    z.object({
      at: z.string(),
      answers: SubmittedAnswersSchema,
      selfScore: z.object({ q2: z.array(z.string()), q3: z.array(z.string()) }),
    }),
  ),
});

/** Saved work on one Lesson 9 code exercise. */
const LldProgressSchema = z.object({
  draft: z.optional(z.string()),
  selfScore: z.optional(z.array(z.string())),
  updatedAt: z.optional(z.string()),
});

const SettingsSchema = z.object({
  /** Read by nothing since `strictOrder`. Kept, because every older save and export has it. */
  skipLock: z.boolean(),
  /** Lock each lesson until the one before it is done. Added after version 1 shipped; absent is off. */
  strictOrder: z.optional(z.boolean()),
  theme: z.enum(['system', 'light', 'dark']),
});

const PlanDateSchema = z.string().check(z.regex(/^\d{4}-\d{2}-\d{2}$/));

export const AppStateSchema = z.object({
  version: z.literal(1),
  lessons: z.record(z.string(), LessonProgressSchema),
  cards: z.record(
    z.string(),
    z.object({ ef: z.number(), interval: z.number(), reps: z.int(), due: z.string() }),
  ),
  mocks: z.array(
    z.object({
      id: z.string(),
      startedAt: z.string(),
      endedAt: z.optional(z.string()),
      notes: z.record(z.string(), z.string()),
      selfScore: z.optional(z.array(z.string())),
    }),
  ),
  plan: z.object({
    /** The foundations course's first day: the only course when version 1 shipped, so it stays here. */
    startDate: z.optional(PlanDateSchema),
    /** The first day of every other course, by course slug. Read both through `planStart`. */
    startDates: z.optional(z.record(z.string(), PlanDateSchema)),
    manualChecked: z.array(z.string()),
  }),
  settings: SettingsSchema,
  /** Code exercise drafts by exercise id. Added after version 1 shipped, so older saves default to {}. */
  lld: z._default(z.record(z.string(), LldProgressSchema), {}),
});

export type Answers = z.infer<typeof AnswersSchema>;
export type SubmittedAnswers = z.infer<typeof SubmittedAnswersSchema>;
export type Settings = z.infer<typeof SettingsSchema>;
export type LldProgress = z.infer<typeof LldProgressSchema>;
export type AppState = z.infer<typeof AppStateSchema>;

export class ImportError extends Error {
  override name = 'ImportError';
}

export function defaultState(): AppState {
  return {
    version: 1,
    lessons: {},
    cards: {},
    mocks: [],
    plan: { manualChecked: [] },
    settings: { skipLock: false, theme: 'system' },
    lld: {},
  };
}

/** The first day of a course's plan (YYYY-MM-DD), if one is set. */
export function planStart(state: AppState, course: CourseSlug): string | undefined {
  return course === 'foundations' ? state.plan.startDate : state.plan.startDates?.[course];
}

/** zod/mini ships no English messages, so say what was expected here. */
function explain(issue: z.core.$ZodIssue): string {
  if (issue.code === 'invalid_type') return `expected ${issue.expected}`;
  if (issue.code === 'invalid_value')
    return `expected one of ${issue.values.map(String).join(', ')}`;
  if (issue.code === 'invalid_format') return `expected the ${issue.format} format`;
  return 'not a valid value';
}

/** Validate unknown input as AppState. Future versions add upgrade steps here. */
export function migrate(input: unknown): AppState {
  const version =
    typeof input === 'object' && input !== null && 'version' in input ? input.version : undefined;
  if (typeof version !== 'number') {
    throw new ImportError("This file isn't a System Design Academy progress export.");
  }
  if (version !== 1) {
    throw new ImportError(`Unsupported progress version: ${String(version)}. Expected version 1.`);
  }
  const result = AppStateSchema.safeParse(input);
  if (!result.success) {
    const issue = result.error.issues[0];
    const path = issue?.path.join('.') || '(root)';
    throw new ImportError(
      `Invalid progress data at ${path}: ${issue ? explain(issue) : 'unknown error'}`,
    );
  }
  return result.data;
}

export function parseStored(raw: string | null): { state: AppState; corrupt: boolean } {
  if (raw === null) return { state: defaultState(), corrupt: false };
  try {
    return { state: migrate(JSON.parse(raw)), corrupt: false };
  } catch {
    return { state: defaultState(), corrupt: true };
  }
}
