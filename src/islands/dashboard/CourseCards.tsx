import { COURSES, lessonBySlug, type Course } from '../../data/curriculum';
import { courseCompletion, nextLessonSlug } from '../../lib/progress';
import { courseHref, lessonHref } from '../../lib/routes';
import type { AppState } from '../../lib/state-schema';
import { useAppState } from '../use-app-state';

interface Props {
  writtenSlugs: readonly string[];
}

function NextStep({
  course,
  state,
  written,
}: {
  course: Course;
  state: AppState;
  written: ReadonlySet<string>;
}) {
  const next = lessonBySlug(nextLessonSlug(state, course.slug) ?? '');
  if (!next) return <p className="text-muted text-sm">You have finished every lesson.</p>;
  if (!written.has(next.slug)) {
    return <p className="text-muted text-sm">Lesson {next.number} arrives in a later phase.</p>;
  }
  return (
    <a className="next-stop-button" href={lessonHref(next.slug)}>
      {next.number === 1 ? 'Start with' : 'Continue with'} Lesson {next.number}
      <span className="sr-only"> of {course.title}</span>
    </a>
  );
}

/** The academy home page's courses, each with its progress and the next lesson to take. */
export default function CourseCards({ writtenSlugs }: Props) {
  const state = useAppState();
  const written = new Set(writtenSlugs);
  return (
    <ul className="course-cards">
      {COURSES.map((course) => {
        const { done, total } = courseCompletion(state, course.slug);
        return (
          <li key={course.slug} className="course-card" data-course={course.slug}>
            <h3 className="text-lg font-semibold">
              <a href={courseHref(course.slug)}>{course.title}</a>
            </h3>
            <p className="text-muted font-serif">{course.description}</p>
            <div className="course-card-foot">
              <p data-course-progress className="text-muted text-sm">
                {done}/{total} lessons done
              </p>
              <div className="progress-track" aria-hidden="true">
                <div
                  className="progress-fill"
                  style={{ width: `${String(Math.round((done / total) * 100))}%` }}
                />
              </div>
              <NextStep course={course} state={state} written={written} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
