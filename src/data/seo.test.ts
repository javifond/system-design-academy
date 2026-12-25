import { describe, expect, test } from 'vitest';
import { TITLE_LIMIT, pageTitle } from '../lib/seo';
import { WRITTEN_SLUGS } from '../lib/written-lessons';
import { COURSES, LESSONS } from './curriculum';
import { MOCKS } from './mocks';
import {
  COURSE_SEO,
  DESCRIPTION_LIMIT,
  LESSON_TITLES,
  MOCK_QUESTIONS,
  PAGE_SEO,
  courseSeo,
  lessonTitle,
  mockSeo,
} from './seo';

const COURSE_PAGES = ['home', 'plan', 'cheatsheet', 'questions', 'mock'] as const;

test('every written lesson has a search title, and no title is left from a lesson that is gone', () => {
  expect(WRITTEN_SLUGS.filter((slug) => !(slug in LESSON_TITLES))).toEqual([]);
  const known = new Set(LESSONS.map((lesson) => lesson.slug));
  expect(Object.keys(LESSON_TITLES).filter((slug) => !known.has(slug))).toEqual([]);
});

test('every mock interview has its question, and no question is left without one', () => {
  expect(Object.keys(MOCK_QUESTIONS).sort()).toEqual(MOCKS.map((mock) => mock.id).sort());
});

test('a lesson without a search title falls back to its own title', () => {
  expect(lessonTitle({ slug: 'not-written-yet', title: 'Not written yet' })).toBe(
    'Not written yet',
  );
});

describe('what a search result shows', () => {
  const entries = [
    ...Object.values(PAGE_SEO),
    ...COURSES.flatMap(({ slug }) => COURSE_PAGES.map((page) => courseSeo(slug, page))),
    ...MOCKS.map((mock) => mockSeo(mock)),
  ];
  const titles = [...entries.map((entry) => entry.title), ...Object.values(LESSON_TITLES)];

  test('titles fit, with or without the site’s name', () => {
    expect(titles.filter((title) => pageTitle(title).length > TITLE_LIMIT)).toEqual([]);
  });

  test('descriptions fit, and say something', () => {
    const descriptions = entries.map((entry) => entry.description);
    expect(descriptions.filter((text) => text.length > DESCRIPTION_LIMIT)).toEqual([]);
    expect(descriptions.filter((text) => text.length < 70)).toEqual([]);
  });

  test('no two pages share a title or a description', () => {
    expect(new Set(titles).size).toBe(titles.length);
    expect(new Set(entries.map((entry) => entry.description)).size).toBe(entries.length);
  });

  test('titles are in sentence case and do not shout', () => {
    expect(titles.filter((title) => /[!]|\b(?:best|ultimate|#1)\b/i.test(title))).toEqual([]);
    expect(titles.filter((title) => !/^[A-Z]/.test(title))).toEqual([]);
  });
});

test('every course has its search text', () => {
  expect(Object.keys(COURSE_SEO).sort()).toEqual(COURSES.map((course) => course.slug).sort());
});
