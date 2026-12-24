import { COURSES, lessonBySlug } from '../data/curriculum';
import type { Flashcard, GlossaryEntry, LessonFrontmatter, Quiz } from '../data/schemas';
import { buildTermIndex, findTerms, type TermIndex } from './acronyms';

export interface IntegrityLesson {
  id: string;
  /** The folder its file is in, under src/content/lessons/. */
  folder: string;
  fileNumber: number;
  data: LessonFrontmatter;
  body: string;
}

export interface IntegrityInput {
  lessons: IntegrityLesson[];
  quizzes: Record<string, Quiz>;
  flashcards: Record<string, Flashcard[]>;
  glossary: readonly GlossaryEntry[];
  /** Lets a parallel-week worktree build lessons 14+ before 10–13 exist. Never set on main. */
  allowLessonGaps?: boolean;
}

const CITE = /<Cite\s+id="([^"]+)"/g;
const TERM = /<Term\s+id="([^"]+)"/g;

function unknownAcronym(text: string, index: TermIndex): string | undefined {
  return findTerms(text, index).find((hit) => !hit.entry)?.token;
}

function checkLesson(
  lesson: IntegrityLesson,
  input: IntegrityInput,
  glossaryIds: Set<string>,
  index: TermIndex,
): string[] {
  const errors: string[] = [];
  const entry = lessonBySlug(lesson.id);
  if (!entry) return [`Lesson "${lesson.id}" is not in the curriculum (src/data/curriculum.ts).`];
  if (lesson.folder !== entry.course) {
    errors.push(
      `Lesson "${lesson.id}" is in folder "${lesson.folder}" but belongs to course "${entry.course}".`,
    );
  }
  if (lesson.fileNumber !== entry.number) {
    errors.push(
      `Lesson "${lesson.id}": file number ${String(lesson.fileNumber)} does not match curriculum number ${String(entry.number)}.`,
    );
  }

  const quiz = input.quizzes[lesson.id];
  if (!quiz) errors.push(`Lesson "${lesson.id}" has no quiz (src/data/quizzes/${lesson.id}.ts).`);
  else if (quiz.lesson !== lesson.id) {
    errors.push(`Quiz file ${lesson.id}.ts declares lesson "${quiz.lesson}".`);
  }

  const cards = input.flashcards[lesson.id] ?? [];
  if (cards.length === 0)
    errors.push(`Lesson "${lesson.id}" has no flashcards (src/data/flashcards/${lesson.id}.ts).`);
  for (const card of cards) {
    if (card.lesson !== lesson.id)
      errors.push(`Flashcard "${card.id}" in ${lesson.id}.ts declares lesson "${card.lesson}".`);
  }

  const sourceIds = new Set(lesson.data.sources.map((source) => source.id));
  for (const [, id] of lesson.body.matchAll(CITE)) {
    if (id && !sourceIds.has(id))
      errors.push(`Lesson "${lesson.id}": <Cite id="${id}"> has no matching source.`);
  }
  for (const [, id] of lesson.body.matchAll(TERM)) {
    if (id && !glossaryIds.has(id))
      errors.push(`Lesson "${lesson.id}": <Term id="${id}"> has no glossary entry.`);
  }
  // Frontmatter text the page shows without the Markdown pipeline (which checks the rest).
  const shown: [field: string, text: string][] = [
    ['summary', lesson.data.summary],
    ['milestone', lesson.data.milestone],
    ...lesson.data.numbers.flatMap((n): [string, string][] => [
      ['numbers', n.label],
      ['numbers', n.value],
    ]),
  ];
  for (const [field, text] of shown) {
    const unknown = unknownAcronym(text, index);
    if (unknown) errors.push(`Lesson "${lesson.id}": ${field} has unknown acronym "${unknown}".`);
  }
  for (const related of lesson.data.related) {
    if (!lessonBySlug(related))
      errors.push(`Lesson "${lesson.id}": related "${related}" is not in the curriculum.`);
  }
  return errors;
}

function checkGlossary(glossary: readonly GlossaryEntry[], index: TermIndex): string[] {
  const errors: string[] = [];
  const ids = new Set<string>();
  const terms = new Map<string, string>();
  for (const entry of glossary) {
    if (ids.has(entry.id)) errors.push(`Glossary id "${entry.id}" is duplicated.`);
    ids.add(entry.id);
    for (const key of [entry.term, ...entry.aliases]) {
      const owner = terms.get(key);
      if (owner !== undefined && owner !== entry.id) {
        errors.push(`Glossary term or alias "${key}" is used by more than one entry.`);
      }
      terms.set(key, entry.id);
    }
    if (!lessonBySlug(entry.lesson)) {
      errors.push(`Glossary "${entry.id}": lesson "${entry.lesson}" is not in the curriculum.`);
    }
    const unknown = unknownAcronym(entry.short, index);
    if (unknown)
      errors.push(`Glossary "${entry.id}": unknown acronym "${unknown}" in short definition.`);
  }
  return errors;
}

function checkFlashcards(flashcards: Record<string, Flashcard[]>, index: TermIndex): string[] {
  const errors: string[] = [];
  const seen = new Set<string>();
  for (const card of Object.values(flashcards).flat()) {
    if (seen.has(card.id)) errors.push(`Flashcard id "${card.id}" is duplicated.`);
    seen.add(card.id);
    // Cards render through the Markdown pipeline, which skips inline code, so this check does too.
    const prose = `${card.front}\n${card.back}`.replace(/`[^`]*`/g, ' ');
    const unknown = unknownAcronym(prose, index);
    if (unknown) errors.push(`Flashcard "${card.id}": unknown acronym "${unknown}".`);
  }
  return errors;
}

/**
 * Cross-file content checks the per-file schemas can't express. Called from the lesson page's
 * getStaticPaths, so any error fails `pnpm build`. Returns [] when everything is consistent.
 */
export function checkIntegrity(input: IntegrityInput): string[] {
  const index = buildTermIndex(input.glossary);
  const glossaryIds = new Set(input.glossary.map((entry) => entry.id));
  const errors = input.lessons.flatMap((lesson) => checkLesson(lesson, input, glossaryIds, index));

  const lessonIds = new Set(input.lessons.map((lesson) => lesson.id));
  for (const course of COURSES) {
    const highest = course.lessons.findLastIndex((l) => lessonIds.has(l.slug));
    const missing = course.lessons.slice(0, highest + 1).filter((l) => !lessonIds.has(l.slug));
    if (missing.length > 0 && input.allowLessonGaps !== true) {
      errors.push(
        `Course "${course.slug}": written lessons must be a contiguous run from 1; missing: ${missing.map((l) => l.number).join(', ')}.`,
      );
    }
  }

  for (const slug of Object.keys(input.quizzes)) {
    if (!lessonIds.has(slug)) errors.push(`Quiz "${slug}" has no matching lesson.`);
  }

  return [
    ...errors,
    ...checkGlossary(input.glossary, index),
    ...checkFlashcards(input.flashcards, index),
  ];
}

/**
 * Course, week and lesson titles appear in the sidebar, dashboard and headers on every page, including
 * lessons not written yet, so their acronyms need glossary entries from the start.
 */
export function checkCurriculumAcronyms(glossary: readonly GlossaryEntry[]): string[] {
  const index = buildTermIndex(glossary);
  const titles = COURSES.flatMap((course) => [
    [`${course.slug} course`, course.title] as const,
    [`${course.slug} description of`, course.description] as const,
    ...course.weeks.map(
      (week) => [`${course.slug} Week ${String(week.number)}`, week.title] as const,
    ),
    ...course.lessons.map(
      (lesson) => [`${course.slug} Lesson ${String(lesson.number)}`, lesson.title] as const,
    ),
  ]);
  return titles.flatMap(([label, title]) => {
    const unknown = new Set(
      findTerms(title, index)
        .filter((hit) => !hit.entry)
        .map((hit) => hit.token),
    );
    return [...unknown].map((token) => `${label} title "${title}": unknown acronym "${token}".`);
  });
}

export function countVerifyMarkers(body: string): number {
  return body.match(/<Verify\b/g)?.length ?? 0;
}
