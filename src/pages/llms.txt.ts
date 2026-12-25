import { getCollection } from 'astro:content';
import type { APIRoute } from 'astro';
import { COURSES } from '../data/curriculum';
import { mocksFor } from '../data/mocks';
import { PAGE_SEO, courseSeo, mockQuestion } from '../data/seo';
import { mockHref } from '../lib/mock-routes';
import { courseHref, lessonHref } from '../lib/routes';
import { SITE_NAME, canonicalUrl } from '../lib/seo';
import { llmsText, type LlmsSection } from '../lib/site-pages';
import { href } from '../lib/url';

export const GET: APIRoute = async ({ site }) => {
  const url = (path: string): string => canonicalUrl(path, site, import.meta.env.BASE_URL);
  const summaries = new Map(
    (await getCollection('lessons')).map((entry) => [entry.id, entry.data.summary]),
  );

  const courses: LlmsSection[] = COURSES.map((course) => ({
    title: course.title,
    summary: course.description,
    links: [
      { name: 'Course page', url: url(courseHref(course.slug)) },
      ...course.lessons.flatMap((lesson) => {
        const note = summaries.get(lesson.slug);
        return note ? [{ name: lesson.title, url: url(lessonHref(lesson.slug)), note }] : [];
      }),
      {
        name: 'Questions and answers',
        url: url(courseHref(course.slug, 'questions')),
        note: courseSeo(course.slug, 'questions').description,
      },
      {
        name: 'Cheatsheet',
        url: url(courseHref(course.slug, 'cheatsheet')),
        note: courseSeo(course.slug, 'cheatsheet').description,
      },
    ],
  }));
  const interviews = COURSES.flatMap(({ slug }) =>
    mocksFor(slug).map((mock) => ({
      name: mockQuestion(mock.id),
      url: url(mockHref(slug, mock.id)),
      note: mock.title,
    })),
  );

  return new Response(
    llmsText({
      name: SITE_NAME,
      summary: PAGE_SEO.home.description,
      sections: [
        ...courses,
        { title: 'Mock interview questions', links: interviews },
        {
          title: 'Reference',
          links: [
            { name: 'Glossary', url: url(href('/glossary')), note: PAGE_SEO.glossary.description },
          ],
        },
      ],
    }),
    { headers: { 'Content-Type': 'text/plain; charset=utf-8' } },
  );
};
