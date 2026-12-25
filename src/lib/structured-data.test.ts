import { expect, test } from 'vitest';
import {
  articleData,
  breadcrumbData,
  flashcardData,
  jsonLd,
  plainText,
  websiteData,
} from './structured-data';

test('text in the data cannot close the script element it sits in', () => {
  const json = jsonLd([{ '@type': 'Thing', name: '</script><script>alert(1)</script>' }]);
  expect(json).not.toContain('<');
  expect(JSON.parse(json)).toMatchObject({
    '@graph': [{ name: '</script><script>alert(1)</script>' }],
  });
});

test('breadcrumbs are numbered from 1, in order', () => {
  expect(
    breadcrumbData([
      { name: 'Courses', url: 'https://e.com/' },
      { name: 'Observability', url: 'https://e.com/courses/observability' },
    ]),
  ).toEqual({
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Courses', item: 'https://e.com/' },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'Observability',
        item: 'https://e.com/courses/observability',
      },
    ],
  });
});

test('a lesson names its publisher by the id the home page defines', () => {
  const home = 'https://e.com/';
  const [, organisation] = websiteData({ home, description: 'd', logo: 'https://e.com/i.png' });
  const article = articleData({
    home,
    url: 'https://e.com/l',
    headline: 'h',
    description: 'd',
    image: 'https://e.com/og.png',
    minutes: 50,
  });
  expect(article).toMatchObject({
    '@type': 'Article',
    timeRequired: 'PT50M',
    publisher: { '@id': organisation?.['@id'] },
  });
});

test('flashcards become questions of the one type Google accepts, each with one answer', () => {
  const data = flashcardData({
    name: 'n',
    about: 'a',
    cards: [{ question: '<p>What is <code>TTL</code>?</p>', answer: '<p>A &lt;maximum&gt;.</p>' }],
  });
  expect(data).toEqual({
    '@type': 'Quiz',
    name: 'n',
    about: { '@type': 'Thing', name: 'a' },
    hasPart: [
      {
        '@type': 'Question',
        eduQuestionType: 'Flashcard',
        text: 'What is TTL?',
        acceptedAnswer: { '@type': 'Answer', text: 'A <maximum>.' },
      },
    ],
  });
});

test('plain text keeps blocks apart, and decodes each entity once', () => {
  expect(plainText('<p>One.</p><ul><li>Two</li><li>Three</li></ul>')).toBe('One. Two Three');
  expect(plainText('<p>a <abbr class="term" title="x">CDN</abbr>, b</p>')).toBe('a CDN, b');
  expect(plainText('&amp;lt; &#x26; &quot;q&quot; &#39;s&#39;')).toBe(`&lt; & "q" 's'`);
});
