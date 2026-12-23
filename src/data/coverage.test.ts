import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { ORIGINAL_LESSONS } from './coverage';
import { LESSONS, lessonBySlug } from './curriculum';
import { LLD_EXERCISES } from './lld-exercises';
import { FLASHCARDS } from './load';

const root = new URL('../../', import.meta.url);
const read = (path: string): string => readFileSync(new URL(path, root), 'utf8');
const h3s = (mdx: string): string[] => [...mdx.matchAll(/^### (.+)$/gm)].map((m) => m[1] ?? '');

/** In every lesson by rule (see remark-lesson-structure.ts), so they need no mapping. */
const SHARED = ['Failure modes', 'When not to use it'];

const pad = (n: number): string => String(n).padStart(2, '0');
const archived = (number: number, slug: string): string =>
  read(`archive/lessons-26/lessons/${pad(number)}-${slug}.mdx`);

/** The condensed lessons that have a file; the heading test below requires all nine. */
const written = LESSONS.flatMap((lesson) => {
  const path = `src/content/lessons/${pad(lesson.number)}-${lesson.slug}.mdx`;
  return existsSync(new URL(path, root)) ? [{ ...lesson, mdx: read(path) }] : [];
});

const WIDGETS: Readonly<Record<string, readonly string[]>> = {
  'request-path': ['RequestLifecycle'],
  'capacity-and-scaling': ['AvailabilityCalculator'],
  'apis-and-realtime': ['TransportTimeline'],
  'storage-and-transactions': ['IsolationSimulator'],
  'replication-and-sharding': ['ReplicationLag', 'HashRing'],
  'consistency-and-caching': ['CacheEviction'],
  'availability-and-resiliency': ['CircuitBreaker'],
  'services-and-events': ['QueueBacklog'],
  'lld-and-case-studies': [],
};

describe('no topic of the original 26 lessons is orphaned', () => {
  test('every archived lesson maps to exactly one condensed lesson, and each of those is used', () => {
    const files = readdirSync(new URL('archive/lessons-26/lessons/', root))
      .filter((file) => file.endsWith('.mdx'))
      .sort();
    expect(ORIGINAL_LESSONS.map((o) => `${pad(o.number)}-${o.slug}.mdx`)).toEqual(files);
    expect(files).toHaveLength(26);
    for (const o of ORIGINAL_LESSONS) expect(lessonBySlug(o.lesson), o.slug).toBeDefined();
    expect(new Set(ORIGINAL_LESSONS.map((o) => o.lesson)).size).toBe(LESSONS.length);
  });

  test('no condensed slug reuses an old one, so old progress cannot complete a new lesson', () => {
    const old = new Set(ORIGINAL_LESSONS.map((o) => o.slug));
    expect(LESSONS.filter((l) => old.has(l.slug))).toEqual([]);
  });

  // [inv:COURSE-topic-coverage]
  test.each(ORIGINAL_LESSONS.map((o) => [o.slug, o] as const))(
    '%s: every topic heading is mapped',
    (_, o) => {
      const topics = h3s(archived(o.number, o.slug)).filter((h) => !SHARED.includes(h));
      expect(Object.keys(o.topics)).toEqual(topics);
    },
  );

  // [inv:COURSE-topic-coverage]
  test('every written lesson has the headings its topics map to, and no others', () => {
    expect(written.map((l) => l.slug)).toEqual(LESSONS.map((l) => l.slug));
    for (const lesson of written) {
      const planned = new Set(
        ORIGINAL_LESSONS.filter((o) => o.lesson === lesson.slug).flatMap((o) =>
          Object.values(o.topics),
        ),
      );
      const actual = h3s(lesson.mdx).filter((h) => !SHARED.includes(h));
      expect(new Set(actual), lesson.slug).toEqual(planned);
    }
  });

  test('widgets and code exercises are kept', () => {
    expect(Object.keys(WIDGETS)).toEqual(LESSONS.map((l) => l.slug));
    expect(Object.values(WIDGETS).flat()).toHaveLength(9);
    for (const lesson of written) {
      for (const widget of WIDGETS[lesson.slug] ?? [])
        expect(lesson.mdx, lesson.slug).toMatch(new RegExp(`<${widget}\\b`));
      if (lesson.slug === 'lld-and-case-studies')
        for (const exercise of LLD_EXERCISES) expect(lesson.mdx).toContain(exercise.id);
    }
  });

  test('every original flashcard is still in the deck of the lesson that replaces its own', () => {
    for (const o of ORIGINAL_LESSONS) {
      const source = read(`src/data/flashcards/topics/${o.slug}.ts`);
      const ids = [...source.matchAll(/^\s+id: '([^']+)'/gm)].map((m) => m[1]);
      expect(ids.length, o.slug).toBeGreaterThan(0);
      const deck = new Set(FLASHCARDS[o.lesson]?.map((card) => card.id));
      expect(
        ids.filter((id) => id === undefined || !deck.has(id)),
        o.slug,
      ).toEqual([]);
    }
  });
});

describe('old lesson URLs', () => {
  // [inv:COURSE-old-urls]
  test('each redirects, with or without a trailing slash, to the lesson that replaces it', () => {
    const { redirects } = JSON.parse(read('vercel.json')) as {
      redirects: { source: string; destination: string; permanent: boolean }[];
    };
    expect(redirects).toEqual(
      ORIGINAL_LESSONS.map((o) => ({
        source: `/lessons/${o.slug}{/}?`,
        destination: `/lessons/${o.lesson}`,
        permanent: false,
      })),
    );
  });
});
