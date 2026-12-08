import { z } from 'astro/zod';
import { OptionIdSchema } from '../data/schemas';

export const STATE_KEY = 'sda:v1';

const AnswersSchema = z.object({
  q1: OptionIdSchema.optional(),
  q2: z.string().optional(),
  q3: z.string().optional(),
});

const SubmittedAnswersSchema = z.object({
  q1: OptionIdSchema,
  q2: z.string(),
  q3: z.string(),
});

const LessonProgressSchema = z.object({
  draft: AnswersSchema.optional(),
  submitted: z
    .object({
      at: z.string(),
      answers: SubmittedAnswersSchema,
      selfScore: z.object({ q2: z.array(z.string()), q3: z.array(z.string()) }),
    })
    .optional(),
});

/** Saved work on one L25 code exercise. */
const LldProgressSchema = z.object({
  draft: z.string().optional(),
  selfScore: z.array(z.string()).optional(),
  updatedAt: z.string().optional(),
});

const SettingsSchema = z.object({
  skipLock: z.boolean(),
  theme: z.enum(['system', 'light', 'dark']),
});

export const AppStateSchema = z.object({
  version: z.literal(1),
  lessons: z.record(z.string(), LessonProgressSchema),
  cards: z.record(
    z.string(),
    z.object({ ef: z.number(), interval: z.number(), reps: z.number().int(), due: z.string() }),
  ),
  mocks: z.array(
    z.object({
      id: z.string(),
      startedAt: z.string(),
      endedAt: z.string().optional(),
      notes: z.record(z.string(), z.string()),
      selfScore: z.array(z.string()).optional(),
    }),
  ),
  plan: z.object({
    startDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .optional(),
    manualChecked: z.array(z.string()),
  }),
  settings: SettingsSchema,
  /** Code exercise drafts by exercise id. Added after version 1 shipped, so older saves default to {}. */
  lld: z.record(z.string(), LldProgressSchema).default({}),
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
    throw new ImportError(`Invalid progress data at ${path}: ${issue?.message ?? 'unknown error'}`);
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
