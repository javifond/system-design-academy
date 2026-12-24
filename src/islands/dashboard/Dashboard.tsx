import type { CSSProperties } from 'react';
import {
  getCourse,
  lessonBySlug,
  type Course,
  type CourseSlug,
  type CurriculumLesson,
} from '../../data/curriculum';
import {
  courseCompletion,
  isSubmitted,
  isUnlocked,
  nextLessonSlug,
  weekCompletion,
} from '../../lib/progress';
import { lessonHref } from '../../lib/routes';
import type { AppState } from '../../lib/state-schema';
import { useAppState } from '../use-app-state';

interface Props {
  course: CourseSlug;
  writtenSlugs: string[];
  /** Milestone text per written lesson, shown on hover/focus in the map. */
  milestones: Record<string, string>;
  hasMocks: boolean;
}

type NodeState = 'done' | 'open' | 'locked' | 'unwritten';

const STATE_LABEL: Record<NodeState, string> = {
  done: 'done',
  open: 'open',
  locked: 'locked',
  unwritten: 'arrives in a later phase',
};

function nodeState(
  state: AppState,
  lesson: CurriculumLesson,
  written: ReadonlySet<string>,
): NodeState {
  if (isSubmitted(state, lesson.slug)) return 'done';
  if (!written.has(lesson.slug)) return 'unwritten';
  return isUnlocked(state, lesson.slug) ? 'open' : 'locked';
}

function NextStop({
  course,
  state,
  written,
  hasMocks,
}: {
  course: Course;
  state: AppState;
  written: ReadonlySet<string>;
  hasMocks: boolean;
}) {
  const slug = nextLessonSlug(state, course.slug);
  const next = slug ? lessonBySlug(slug) : undefined;
  if (!next) {
    return (
      <div className="next-stop">
        <p className="font-semibold">You have finished all {course.lessons.length} lessons.</p>
        <p className="text-muted text-sm">
          {hasMocks
            ? 'Review with flashcards, or run a mock interview.'
            : 'Review with flashcards.'}
        </p>
      </div>
    );
  }
  const isWritten = written.has(next.slug);
  return (
    <div
      className="next-stop"
      style={{ '--line': `var(--line-${String(next.week)})` } as CSSProperties}
    >
      <p className="next-stop-label">
        Next stop: Week {next.week}, Lesson {next.number}
      </p>
      <p className="next-stop-title">{next.title}</p>
      {isWritten ? (
        <a className="next-stop-button" href={lessonHref(next.slug)}>
          Continue with Lesson {next.number}
        </a>
      ) : (
        <>
          <button type="button" className="next-stop-button" disabled>
            Continue with Lesson {next.number}
          </button>
          <p className="text-muted text-sm">Lesson {next.number} arrives in a later phase.</p>
        </>
      )}
    </div>
  );
}

export default function Dashboard({
  course: courseSlug,
  writtenSlugs,
  milestones,
  hasMocks,
}: Props) {
  const course = getCourse(courseSlug);
  const state = useAppState();
  const written = new Set(writtenSlugs);
  const { done, total } = courseCompletion(state, courseSlug);
  const percent = Math.round((done / total) * 100);

  return (
    <div className="grid gap-10">
      <div className="grid gap-4 md:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <NextStop course={course} state={state} written={written} hasMocks={hasMocks} />
        <div className="progress-card">
          <p data-overall-progress>
            <span className="progress-count">
              {done}/{total}
            </span>{' '}
            lessons done ({percent}%)
          </p>
          <div className="progress-track" aria-hidden="true">
            <div className="progress-fill" style={{ width: `${String(percent)}%` }} />
          </div>
        </div>
      </div>

      <section aria-labelledby="route-heading" className="grid gap-4">
        <h2 id="route-heading" className="text-xl font-semibold">
          Your route
        </h2>
        <ol className="map">
          {course.weeks.map((week) => {
            const completion = weekCompletion(state, courseSlug, week.number);
            return (
              <li
                key={week.number}
                className="map-week"
                style={{ '--line': `var(--line-${String(week.number)})` } as CSSProperties}
              >
                <h3 className="map-week-heading">
                  <span className="map-week-num">Week {week.number}</span>
                  <span className="map-week-title">{week.title}</span>
                </h3>
                <ol className="map-line">
                  {week.lessons.map((lesson) => {
                    const nodeStateValue = nodeState(state, lesson, written);
                    const label = `Lesson ${String(lesson.number)}: ${lesson.title}, ${STATE_LABEL[nodeStateValue]}`;
                    const milestone = milestones[lesson.slug];
                    return (
                      <li key={lesson.slug}>
                        {written.has(lesson.slug) ? (
                          <a
                            className="map-node"
                            href={lessonHref(lesson.slug)}
                            data-map-lesson={lesson.slug}
                            data-state={nodeStateValue}
                            data-tip-title={`Lesson ${String(lesson.number)}: ${lesson.title}`}
                            data-tip={milestone ? `After it you can: ${milestone}` : ''}
                          >
                            <span aria-hidden="true">{lesson.number}</span>
                            <span className="sr-only">{label}</span>
                          </a>
                        ) : (
                          <span
                            className="map-node"
                            data-map-lesson={lesson.slug}
                            data-state={nodeStateValue}
                            title={`Lesson ${String(lesson.number)}: ${lesson.title} (arrives in a later phase)`}
                          >
                            <span aria-hidden="true">{lesson.number}</span>
                            <span className="sr-only">{label}</span>
                          </span>
                        )}
                      </li>
                    );
                  })}
                </ol>
                <p className="map-count">
                  {completion.done}/{completion.total}
                  <span className="sr-only"> lessons done in week {week.number}</span>
                </p>
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}
