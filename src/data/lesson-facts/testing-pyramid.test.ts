import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';

// Every sourced figure here was checked against its source in December 2026.

const LESSON = readFileSync(
  new URL('../../content/lessons/testing-deployment/01-testing-pyramid.mdx', import.meta.url),
  'utf8',
);
const literal = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** The table row whose first cell starts with the given text, as trimmed cells. */
function row(start: string): string[] {
  const line = LESSON.split('\n').find((l) => l.startsWith(`| ${start}`)) ?? '';
  return line
    .split('|')
    .slice(1, -1)
    .map((cell) => cell.trim());
}

describe('Testing and deployment lesson 1 figures', () => {
  test.each([
    [
      'Google’s first published guess at a mix of unit, integration and end-to-end tests (2015)',
      '70/20/10',
      'just-say-no',
    ],
    ['Google’s later guess at the same mix (2020)', '80/15/5', 'swe-book-testing'],
    ['How long a unit test may take before Google calls it slow', '0.1 seconds', 'just-say-no'],
    [
      'Time limits for small, medium and large tests at Google, in 2010',
      '60, 300 and 900 or more seconds',
      'test-sizes',
    ],
    ['DORA’s limit for feedback from automated tests', 'Under 10 minutes', 'dora-test-automation'],
  ])('%s', (label, value, source) => {
    expect(LESSON).toMatch(
      new RegExp(
        `label: ${literal(label)}\\n\\s+value: '${literal(value)}'\\n\\s+illustrative: false\\n\\s+sourceId: ${source}\\n`,
      ),
    );
  });

  test('test sizes match Google’s 2010 table', () => {
    expect(row('A test of this size')).toEqual(['A test of this size', 'Small', 'Medium', 'Large']);
    expect(row('May use the network').slice(1)).toEqual(['No', 'Only `localhost`', 'Yes']);
    expect(row('May use a database').slice(1)).toEqual(['No', 'Yes', 'Yes']);
    expect(row('Must finish within').slice(1)).toEqual([
      '60 seconds',
      '300 seconds',
      '900 seconds or longer',
    ]);
  });

  test('the ratios are quoted as guesses, never as a rule', () => {
    expect(LESSON).toMatch(/70\/20\/10\. Google wrote that in 2015, as “a good first guess”/);
    expect(LESSON).toMatch(
      /around 80% unit, 15% integration and 5% end-to-end, as “a very rough guideline”/,
    );
  });

  test('the coverage study keeps its size and its condition', () => {
    expect(LESSON).toMatch(/31,000 generated test suites for five large Java programs/);
    expect(LESSON).toMatch(/once the number of tests was held constant/);
  });

  test('the scenario’s loss follows from its own numbers', () => {
    expect(LESSON).toMatch(/\*\*18:05\.\*\*/);
    expect(LESSON).toMatch(/\*\*18:31\.\*\*/);
    const lost = 300 * 0.4 * 26;
    expect(LESSON).toContain(`about ${lost.toLocaleString('en-GB')} orders. <Illustrative />`);
  });
});
