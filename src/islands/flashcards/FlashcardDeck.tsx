import { useEffect, useEffectEvent, useId, useRef, useState } from 'react';
import type { CourseSlug } from '../../data/curriculum';
import { formatDay, localDate } from '../../lib/dates';
import { cardsForState, dueQueue, nextDueDate, type DeckCard } from '../../lib/deck';
import { nextLessonSlug, reviewCard } from '../../lib/progress';
import { GRADES, previewIntervals, type Grade } from '../../lib/srs';
import { useAppState, useHydrated } from '../use-app-state';
import { useLocalDate } from '../use-local-date';

export interface LessonRef {
  slug: string;
  course: CourseSlug;
  courseTitle: string;
  number: number;
  title: string;
  href: string;
  written: boolean;
}

interface Props {
  cards: DeckCard[];
  lessons: LessonRef[];
  courses: { slug: CourseSlug; title: string }[];
}

const GRADE_LABEL: Record<Grade, string> = {
  again: 'Again',
  hard: 'Hard',
  good: 'Good',
  easy: 'Easy',
};
const KIND_LABEL: Record<DeckCard['kind'], string> = {
  concept: 'Concept',
  number: 'Number',
  'trade-off': 'Trade-off',
  term: 'Glossary term',
};

function days(n: number): string {
  return n === 1 ? 'tomorrow' : `in ${String(n)} days`;
}

/** Keys typed into a control keep their own meaning. */
function typingTarget(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))
  );
}

export default function FlashcardDeck({ cards, lessons, courses }: Props) {
  const state = useAppState();
  const hydrated = useHydrated();
  const today = useLocalDate();
  // Cards graded Again come back once more before the session ends.
  const [relearn, setRelearn] = useState<string[]>([]);
  const [revealedId, setRevealedId] = useState<string | null>(null);
  const [reviewed, setReviewed] = useState(0);
  const [course, setCourse] = useState<CourseSlug | 'all'>('all');
  const filterId = useId();
  const frontRef = useRef<HTMLDivElement>(null);
  const answerRef = useRef<HTMLButtonElement>(null);
  const backRef = useRef<HTMLDivElement>(null);
  const doneRef = useRef<HTMLDivElement>(null);

  const courseOf = new Map(lessons.map((lesson) => [lesson.slug, lesson.course]));
  const deck = cardsForState(cards, state).filter(
    (card) => course === 'all' || courseOf.get(card.lesson) === course,
  );
  const { due, fresh } = dueQueue(deck, state.cards, today);
  const queued = new Set([...due, ...fresh].map((card) => card.id));
  const relearning = relearn
    .map((id) => deck.find((card) => card.id === id))
    .filter((card): card is DeckCard => card !== undefined && !queued.has(card.id));
  const queue = [...due, ...fresh, ...relearning];
  const current = queue[0];
  const revealed = current !== undefined && revealedId === current.id;

  function reveal(): void {
    if (!current || revealed) return;
    setRevealedId(current.id);
    // The Show answer button is about to disappear; keep keyboard focus in the card.
    requestAnimationFrame(() => backRef.current?.focus());
  }

  function grade(value: Grade): void {
    if (!current || !revealed) return;
    const id = current.id;
    // Read the date now, not when the page opened, so a review after midnight counts from the new day.
    reviewCard(id, value, localDate());
    setRelearn((list) => [
      ...list.filter((other) => other !== id),
      ...(value === 'again' ? [id] : []),
    ]);
    setReviewed((n) => n + 1);
    setRevealedId(null);
    requestAnimationFrame(() =>
      (frontRef.current ?? answerRef.current ?? doneRef.current)?.focus(),
    );
  }

  const onKey = useEffectEvent((event: KeyboardEvent) => {
    if (event.metaKey || event.ctrlKey || event.altKey || typingTarget(event.target)) return;
    if (event.key === ' ' || event.key === 'Enter') {
      // A focused button or link handles its own Space and Enter.
      if (event.target instanceof HTMLElement && event.target.closest('button, a')) return;
      if (!current || revealed) return;
      event.preventDefault();
      reveal();
      return;
    }
    const index = ['1', '2', '3', '4'].indexOf(event.key);
    const value = GRADES[index];
    if (value && revealed) {
      event.preventDefault();
      grade(value);
    }
  });

  useEffect(() => {
    const listener = (event: KeyboardEvent): void => {
      onKey(event);
    };
    window.addEventListener('keydown', listener);
    return () => {
      window.removeEventListener('keydown', listener);
    };
  }, []);

  if (!hydrated) {
    return (
      <div className="fc-deck" data-deck data-ready="false">
        <p className="text-muted">Loading your deck…</p>
      </div>
    );
  }

  const filter = (
    <p className="fc-filter">
      <label htmlFor={filterId}>Course</label>
      <select
        id={filterId}
        value={course}
        onChange={(event) => {
          setCourse(courses.find((c) => c.slug === event.target.value)?.slug ?? 'all');
          setRevealedId(null);
        }}
      >
        <option value="all">All courses</option>
        {courses.map(({ slug, title }) => (
          <option key={slug} value={slug}>
            {title}
          </option>
        ))}
      </select>
    </p>
  );

  const counts = (
    <dl className="fc-counts">
      <div>
        <dt>Due</dt>
        <dd data-count="due">{due.length + relearning.length}</dd>
      </div>
      <div>
        <dt>New</dt>
        <dd data-count="new">{fresh.length}</dd>
      </div>
      <div>
        <dt>Reviewed today</dt>
        <dd data-count="reviewed">{reviewed}</dd>
      </div>
    </dl>
  );

  if (deck.length === 0) {
    // The next lesson of the course chosen, or of the first course that has one ready.
    const next = courses
      .filter(({ slug }) => course === 'all' || slug === course)
      .map(({ slug }) => lessons.find((l) => l.slug === nextLessonSlug(state, slug)))
      .find((l) => l?.written);
    return (
      <div className="fc-deck" data-deck data-ready="true">
        {filter}
        <div className="fc-empty">
          <p className="font-semibold">
            {course === 'all' ? 'Your deck is empty.' : 'No cards from this course yet.'}
          </p>
          <p className="text-muted">Cards join your deck when you submit a lesson’s quiz.</p>
          {next && (
            <a className="next-stop-button" href={next.href}>
              Go to {next.courseTitle}, Lesson {next.number}: {next.title}
            </a>
          )}
        </div>
      </div>
    );
  }

  if (!current) {
    const next = nextDueDate(deck, state.cards, today);
    return (
      <div className="fc-deck" data-deck data-ready="true">
        {filter}
        {counts}
        <div className="fc-empty" role="status" ref={doneRef} tabIndex={-1} data-deck-done>
          <p className="font-semibold">All caught up.</p>
          <p className="text-muted">
            {next ? `Next review: ${formatDay(next)}. ` : ''}
            {deck.length} {deck.length === 1 ? 'card' : 'cards'} in your deck.
          </p>
        </div>
      </div>
    );
  }

  const lesson = lessons.find((l) => l.slug === current.lesson);
  const intervals = previewIntervals(state.cards[current.id]);

  return (
    <div className="fc-deck" data-deck data-ready="true">
      {filter}
      {counts}
      <article className="fc-card" aria-labelledby="fc-front-label">
        <p className="fc-meta">
          <span className="fc-kind">{KIND_LABEL[current.kind]}</span>
          {lesson && (
            <a href={lesson.href}>
              {lesson.courseTitle}, Lesson {lesson.number}: {lesson.title}
            </a>
          )}
        </p>
        <h2 id="fc-front-label" className="sr-only">
          Question
        </h2>
        <div
          ref={frontRef}
          tabIndex={-1}
          className="fc-front prose prose-sda max-w-none font-serif"
          data-card-front
          dangerouslySetInnerHTML={{ __html: current.front }}
        />
        <div className="fc-back-region" aria-live="polite">
          {revealed && (
            <>
              <h3 className="sr-only">Answer</h3>
              <div
                ref={backRef}
                tabIndex={-1}
                className="fc-back prose prose-sda max-w-none font-serif"
                data-card-back
                dangerouslySetInnerHTML={{ __html: current.back }}
              />
            </>
          )}
        </div>
        <div className="fc-actions">
          {revealed ? (
            <div className="fc-grades" role="group" aria-label="How well did you know it?">
              {GRADES.map((value, i) => (
                <button
                  key={value}
                  type="button"
                  className={`fc-grade fc-grade-${value}`}
                  aria-keyshortcuts={String(i + 1)}
                  onClick={() => {
                    grade(value);
                  }}
                >
                  <span className="fc-grade-label">{GRADE_LABEL[value]}</span>
                  <span className="fc-grade-when">{days(intervals[value])}</span>
                </button>
              ))}
            </div>
          ) : (
            <button
              ref={answerRef}
              type="button"
              className="next-stop-button"
              aria-keyshortcuts="Space"
              onClick={reveal}
            >
              Show answer
            </button>
          )}
          <p className="fc-keys text-muted">
            {revealed ? 'Keys 1–4 grade the card.' : 'Space shows the answer.'}
          </p>
        </div>
      </article>
    </div>
  );
}
