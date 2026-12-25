import { COURSES } from '../data/curriculum';
import { mocksFor } from '../data/mocks';
import { mockHref } from './mock-routes';
import { courseHref, lessonHref } from './routes';
import { href } from './url';
import { isWritten } from './written-lessons';

/**
 * Every page that belongs in a search index, as a site path. The end-to-end tests compare this
 * with the built pages, so a new kind of page cannot be forgotten here.
 */
export function indexablePages(): string[] {
  return [
    href('/'),
    ...COURSES.flatMap((course) => {
      const mocks = mocksFor(course.slug);
      return [
        courseHref(course.slug),
        ...course.lessons.filter((l) => isWritten(l.slug)).map((l) => lessonHref(l.slug)),
        courseHref(course.slug, 'questions'),
        courseHref(course.slug, 'cheatsheet'),
        courseHref(course.slug, 'plan'),
        ...(mocks.length > 0 ? [courseHref(course.slug, 'mock')] : []),
        ...mocks.map((mock) => mockHref(course.slug, mock.id)),
      ];
    }),
    href('/glossary'),
    href('/flashcards'),
  ];
}

const escapeXml = (text: string): string =>
  text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');

/**
 * No `lastmod`: Google uses it only where it is reliably right, and the site records no dates.
 * No `priority` or `changefreq`: Google ignores both.
 */
export function sitemapXml(urls: readonly string[]): string {
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls.map((url) => `  <url><loc>${escapeXml(url)}</loc></url>`),
    '</urlset>',
    '',
  ].join('\n');
}

/** Every crawler is welcome, those of AI tools included. */
export function robotsText(sitemap: string): string {
  return `User-agent: *\nAllow: /\n\nSitemap: ${sitemap}\n`;
}

export interface LlmsSection {
  title: string;
  summary?: string;
  links: readonly { name: string; url: string; note?: string }[];
}

/** An index of the site for language models, in the format of https://llmstxt.org/. */
export function llmsText(options: {
  name: string;
  summary: string;
  sections: readonly LlmsSection[];
}): string {
  const label = (text: string): string => text.replace(/[[\]]/g, '\\$&');
  const blocks = options.sections.map(({ title, summary, links }) =>
    [
      `## ${title}`,
      ...(summary ? [summary] : []),
      links
        .map(({ name, url, note }) => `- [${label(name)}](${url})${note ? `: ${note}` : ''}`)
        .join('\n'),
    ].join('\n\n'),
  );
  return `${[`# ${options.name}`, `> ${options.summary}`, ...blocks].join('\n\n')}\n`;
}
