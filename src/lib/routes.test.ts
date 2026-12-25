import { afterEach, expect, test, vi } from 'vitest';
import { COURSES, LESSONS } from '../data/curriculum';
import { mockHref } from './mock-routes';
import { courseHref, lessonHref } from './routes';

afterEach(() => {
  vi.unstubAllEnvs();
});

test('a lesson lives under its own course', () => {
  expect(lessonHref('request-path')).toBe('/courses/foundations/lessons/request-path');
  expect(lessonHref('agent-loop')).toBe('/courses/harness-engineering/lessons/agent-loop');
});

test('an unknown lesson slug throws, so a bad link fails the build', () => {
  expect(() => lessonHref('nope')).toThrow(/Unknown lesson slug: nope/);
});

test('a course has a dashboard and its own pages', () => {
  expect(courseHref('foundations')).toBe('/courses/foundations');
  expect(courseHref('foundations', 'plan')).toBe('/courses/foundations/plan');
});

test('a design question lives under its course’s mock interviews', () => {
  expect(mockHref('foundations', 'url-shortener')).toBe('/courses/foundations/mock/url-shortener');
  expect(() => mockHref('foundations', 'nope')).toThrow(/Unknown mock interview: nope/);
  expect(() => mockHref('observability', 'url-shortener')).toThrow(/Unknown mock interview/);
});

test('every link follows the base path', () => {
  vi.stubEnv('BASE_URL', '/sda/');
  expect(lessonHref('request-path')).toBe('/sda/courses/foundations/lessons/request-path');
  expect(courseHref('harness-engineering')).toBe('/sda/courses/harness-engineering');
});

test('no two pages share a URL', () => {
  const urls = [
    ...COURSES.map((c) => courseHref(c.slug)),
    ...LESSONS.map((l) => lessonHref(l.slug)),
  ];
  expect(new Set(urls).size).toBe(urls.length);
});
