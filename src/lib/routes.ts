import { lessonBySlug, type CourseSlug } from '../data/curriculum';
import { href } from './url';

/** The pages a course can have besides its dashboard and lessons. */
export type CoursePage = 'plan' | 'cheatsheet' | 'questions' | 'mock';

/** A course's dashboard, or one of its pages. */
export function courseHref(course: CourseSlug, page?: CoursePage): string {
  return href(page === undefined ? `/courses/${course}` : `/courses/${course}/${page}`);
}

/** A lesson, under its own course. Throws on an unknown slug, so a bad link fails the build. */
export function lessonHref(slug: string): string {
  const lesson = lessonBySlug(slug);
  if (!lesson) throw new Error(`Unknown lesson slug: ${slug}`);
  return href(`/courses/${lesson.course}/lessons/${slug}`);
}
