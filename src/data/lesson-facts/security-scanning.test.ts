import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import quiz from '../quizzes/security-scanning';

// Every sourced figure here was checked against its source in December 2026.

const LESSON = readFileSync(
  new URL('../../content/lessons/security-testing/03-security-scanning.mdx', import.meta.url),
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

/** The numbers in a cell, without those inside code. */
const numbersIn = (cell: string): number[] =>
  [...cell.replace(/`[^`]*`/g, '').matchAll(/\d+/g)].map((m) => Number(m[0]));
const sum = (values: number[]): number => values.reduce((a, b) => a + b, 0);

describe('Security testing lesson 3 figures', () => {
  test.each([
    [
      'Share of reports without a fix that Google accepts from a check in code review',
      'Less than 10%',
      'google-static',
    ],
    [
      'Fix rate of the same analysis at Facebook, as comments on a change',
      'Over 70%, against near zero as a list',
      'facebook-static',
    ],
    [
      'Test cases in version 1.2 of the OWASP Benchmark for Java',
      '2,740, real flaws and harmless look-alikes',
      'benchmark-cases',
    ],
    [
      'Results that GitHub keeps from one run of a tool',
      'The top 5,000, and it rejects a run with over 25,000',
      'github-sarif',
    ],
  ])('%s', (label, value, source) => {
    expect(LESSON).toMatch(
      new RegExp(
        `label: ${literal(label)}\\n\\s+value: '${literal(value)}'\\n\\s+illustrative: false\\n\\s+sourceId: ${source}\\n`,
      ),
    );
  });

  test('the test cases of the OWASP Benchmark for Java 1.2 add up', () => {
    const cases = [251, 246, 236, 59, 268, 67, 504, 126, 493, 35, 455];
    expect(sum(cases)).toBe(2740);
  });

  test('sourced statements that are easy to get wrong', () => {
    expect(LESSON).toContain('must produce **no** false alarms');
    expect(LESSON).toContain('has no field for an end date');
    expect(LESSON).toContain('`new`, `unchanged`, `updated` and `absent`');
    expect(LESSON).toContain('by default above 5 GB or after 3 hours');
    expect(LESSON).toMatch(/setting to avoid that link, and it is off by default/);
    expect(LESSON).toContain('“Active scanning is an attack on those targets”');
    expect(LESSON).toMatch(/only if all of its lines are in the diff/);
  });

  test('the free edition of Semgrep is said to miss the flow through a second function', () => {
    expect(LESSON).toContain('**It reported the first and not the second.**');
    expect(LESSON).toContain('It analyses one function at a time');
  });

  test('from 214 results to 11', () => {
    const start = row('**Start**');
    expect(sum(numbersIn(start[1] ?? ''))).toBe(214);
    let left = Number(start[3]);
    expect(left).toBe(214);
    for (const question of ['Same cause?', 'Part of what we run?', 'True?']) {
      const [, what, out, rest] = row(`**${question}**`);
      expect(sum(numbersIn(what ?? ''))).toBe(Number(out));
      left -= Number(out);
      expect(Number(rest)).toBe(left);
    }
    const urgent = row('**Urgent?**');
    expect(urgent[1]).toMatch(/^37 of low harm/);
    expect(Number(urgent[2])).toBe(37);
    expect(left - 37).toBe(11);
    expect(Number(urgent[3])).toBe(11);
    // two urgent ones, and the remaining nine
    expect(11 - 2).toBe(9);
    // of the 54 + 37 + 5 duplicates, no tool loses more results than it had
    expect(54 + 26 + 15).toBeLessThan(162);
    expect(37 + 5).toBeLessThan(52);
  });

  test('the hours for reading', () => {
    expect(Math.round((214 * 10) / 60)).toBe(36);
    expect(Math.round((77 * 10) / 60)).toBe(13);
    expect(LESSON).toContain('would take 36 hours');
    expect(LESSON).toContain('People read 77, in 13 hours');
  });

  test('half of the routes were asked after the session had ended', () => {
    const routes = 120;
    const secondsEach = 30;
    const reached = (30 * 60) / secondsEach;
    expect(reached).toBe(60);
    expect(LESSON).toContain(`${String(routes)} routes, 120 asked, ${String(reached)} reached`);
    expect((routes * secondsEach) / 3600).toBe(1);
    const perRoute = 1200;
    expect(perRoute / secondsEach).toBeLessThan(50); // the course’s limit for a tester
    expect(LESSON).toContain(
      `${((routes - reached) * perRoute).toLocaleString('en-GB')} of ${(routes * perRoute).toLocaleString('en-GB')} requests`,
    );
    // the planted flaw that was found lies before the end of the session, the other after it
    expect(12).toBeLessThanOrEqual(reached);
    expect(97).toBeGreaterThan(reached);
  });

  test('the second scan', () => {
    expect(31 - 22).toBe(9);
    expect(9 - 4 - 3).toBe(2);
    // 38 routes without the header at first (one kept, 37 taken out as duplicates), then 22 more
    expect(LESSON).toContain('One missing header on 38 routes');
    expect(1 + 37 + 22).toBe(60);
    expect(LESSON).toContain('One line removed 60 results');
  });

  test('question 1: what each option stops', () => {
    const found = [10, 40, 150];
    const real = [10, 12, 15];
    const [a, b, c, d] = quiz.q1.options.map((o) => o.why);
    expect(500 / 10).toBe(50);
    expect(a).toContain(`${String(sum(found))} of 500`);
    expect(a).toContain(`${String(sum(found) - sum(real))} of the 200 wrongly`);
    expect(b).toContain('22 serious flaws');
    expect(b).toContain('28 of the 50 stops');
    expect(c).toContain('ten times out of ten');
    expect(d).toContain('about four results a day');
    expect(40 / 10).toBe(4);
    expect(quiz.q1.options.find((o) => o.correct)?.id).toBe('D');
  });

  test('question 2: the nightly scan grew, and the baseline is as big as the scan', () => {
    expect(171 - 140).toBe(31);
    expect(quiz.q2.prompt).toContain('140      151      162      171');
    expect(quiz.q2.prompt).toContain('baseline   172 results');
    expect(quiz.q2.modelAnswer).toContain('grew by 31 results');
  });

  test('question 3: the time of the scans', () => {
    const seconds = (180 * 1500) / 20;
    expect(seconds).toBe(13_500);
    expect(seconds / 3600).toBe(3.75);
    expect((seconds * 3) / 3600).toBe(11.25);
    expect((seconds * 2) / 3600).toBe(7.5);
    expect(10 * 1500 * 3).toBe(45_000);
    expect(Math.round(45_000 / 20 / 60)).toBe(38);
    expect(3 * 4).toBe(12);
  });
});
