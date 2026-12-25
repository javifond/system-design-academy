import type { CourseSlug } from '../../data/curriculum';
import { mocksFor } from '../../data/mocks';
import { courseHref } from '../../lib/routes';
import { href } from '../../lib/url';

export interface NavLink {
  href: string;
  label: string;
}

/** Header links: the course's own pages when inside one, then the pages every course shares. */
export function navLinks(course: CourseSlug | undefined): NavLink[] {
  return [
    ...(course
      ? [
          { href: courseHref(course, 'plan'), label: 'Plan' },
          { href: courseHref(course, 'cheatsheet'), label: 'Cheatsheet' },
          { href: courseHref(course, 'questions'), label: 'Questions' },
          ...(mocksFor(course).length > 0
            ? [{ href: courseHref(course, 'mock'), label: 'Mock interviews' }]
            : []),
        ]
      : []),
    { href: href('/flashcards'), label: 'Flashcards' },
    { href: href('/glossary'), label: 'Glossary' },
  ];
}
