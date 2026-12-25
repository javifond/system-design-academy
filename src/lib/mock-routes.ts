import type { CourseSlug } from '../data/curriculum';
import { mocksFor } from '../data/mocks';
import { courseHref } from './routes';

/**
 * A mock interview's own page. Apart from `routes.ts`, which islands import: this module brings
 * every interview's text with it. Throws on an unknown id, so a bad link fails the build.
 */
export function mockHref(course: CourseSlug, id: string): string {
  if (!mocksFor(course).some((mock) => mock.id === id)) {
    throw new Error(`Unknown mock interview: ${id} in ${course}`);
  }
  return `${courseHref(course, 'mock')}/${id}`;
}
