import { FlashcardSchema, QuizSchema, type Flashcard, type Quiz } from './schemas';

const slugOf = (path: string): string => /([^/]+)\.ts$/.exec(path)?.[1] ?? path;

function parseModules<T>(
  modules: Record<string, { default: unknown }>,
  parse: (value: unknown) => T,
): Record<string, T> {
  return Object.fromEntries(
    Object.entries(modules).map(([path, mod]) => {
      try {
        return [slugOf(path), parse(mod.default)];
      } catch (error) {
        const reason = error instanceof Error ? error.message : String(error);
        throw new Error(`Invalid content in src/data/${path.replace('./', '')}: ${reason}`, {
          cause: error,
        });
      }
    }),
  );
}

export const QUIZZES: Readonly<Record<string, Quiz>> = parseModules(
  import.meta.glob<{ default: unknown }>('./quizzes/*.ts', { eager: true }),
  (value) => QuizSchema.parse(value),
);

export const FLASHCARDS: Readonly<Record<string, Flashcard[]>> = parseModules(
  import.meta.glob<{ default: unknown }>('./flashcards/*.ts', { eager: true }),
  (value) => FlashcardSchema.array().parse(value),
);
