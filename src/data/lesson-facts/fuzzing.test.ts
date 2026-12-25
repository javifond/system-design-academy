import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import quiz from '../quizzes/fuzzing';

// Every sourced figure here was checked against its source in December 2026.

const LESSON = readFileSync(
  new URL('../../content/lessons/security-testing/05-fuzzing.mdx', import.meta.url),
  'utf8',
);
/** The lesson with its line breaks as spaces, for sentences that the formatter wraps. */
const TEXT = LESSON.replace(/\s+/g, ' ');
const literal = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** The first TypeScript block that contains the given text. */
function snippet(containing: string): string {
  const blocks = [...LESSON.matchAll(/```ts\n([\s\S]*?)```/g)].map((m) => m[1] ?? '');
  const found = blocks.find((block) => block.includes(containing));
  if (!found) throw new Error(`No snippet contains "${containing}"`);
  return found;
}

/** Runs TypeScript as the reader would, and returns what it prints. */
const run = (code: string): string =>
  execFileSync(process.execPath, ['--input-type=module-typescript', '--eval', code], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  }).trim();

const madrid = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Madrid',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});
const clock = (start: string, minutes = 0): string =>
  madrid.format(new Date(Date.parse(start) + minutes * 60_000));

/** The lesson's slow version, without Temporal, so that it runs in every Node.js version. */
function slowPrice(start: string, minutes: number): number {
  let cents = 0;
  for (let m = 0; m < minutes; m++) {
    const hour = Number(clock(start, m).slice(0, 2));
    cents += hour < 6 || hour >= 22 ? 20 : 30;
  }
  return cents;
}

const YEAR = 365 * 24 * 60;
const oneInAYear = (1 + 240) / 2 / YEAR;

describe('Security testing lesson 5 figures', () => {
  test.each([
    ['Inputs that fast-check tries for each property if you set nothing', '100', 'fc-what'],
    ['Least time that OSS-Fuzz advises for fuzzing in a pull request', '600 s', 'cifuzz'],
    ['Time after which Go’s fuzzer calls one input too slow', '1 s', 'go-fuzz'],
    [
      'Vulnerabilities and bugs that OSS-Fuzz helped to find and fix, in 1,000 projects, by August 2023',
      'over 10,000 and 36,000',
      'oss-fuzz',
    ],
  ])('%s', (label, value, source) => {
    expect(LESSON).toMatch(
      new RegExp(
        `label: ${literal(label)}\\n\\s+value: '${literal(value)}'\\n\\s+illustrative: false\\n\\s+sourceId: ${source}\\n`,
      ),
    );
  });

  test('the study of 1989, and the sorted lists of the QuickCheck paper', () => {
    expect(TEXT).toContain('almost 90 utilities, on six versions of Unix, and 24 to 33% of them');
    expect(TEXT).toContain('Of the 100 lists that were left, 49 were empty and 32 had one element');
  });

  test('since version 5 of fast-check, assert returns a promise', () => {
    expect(TEXT).toContain('Since version 5, `assert` always returns a promise');
    const calls = [...LESSON.matchAll(/^.*fc\.assert\(/gm)].map(([line]) => line.trim());
    expect(calls).toHaveLength(2);
    for (const call of calls) expect(call).toBe('await fc.assert(');
  });

  test('libFuzzer is presented as maintained, but not developed by its first authors', () => {
    expect(TEXT).toContain('its first authors have stopped active work on it');
  });

  test('the generator in one file prints what the lesson shows', () => {
    const code = snippet('const addsUp');
    const output = run(code);
    expect(output.split('\n')).toHaveLength(3);
    expect(LESSON).toContain(output);
    // The three simpler totals that the shrinker tried after €52.21.
    expect([Math.floor(5221 / 2), 5221 - 1].map((n) => n % 2)).toEqual([0, 0]);
    expect(TEXT).toContain('The shrinker tried half, which is €26.10');
    expect(TEXT).toContain('one cent less, which is €52.20');
    expect(23_800 / 100).toBe(238);
  });

  test('the repaired split keeps both properties', () => {
    const split = (total: number, people: number): number[] =>
      Array.from({ length: people }, (_, i) => Math.floor((total + i) / people));
    expect(snippet('Array.from({ length: people }')).toContain('Math.floor((total + i) / people)');
    for (let total = 0; total <= 500; total++) {
      for (let people = 1; people <= 8; people++) {
        const parts = split(total, people);
        expect(parts.reduce((a, b) => a + b, 0)).toBe(total);
        expect(Math.max(...parts) - Math.min(...parts)).toBeLessThanOrEqual(1);
      }
    }
  });

  test('the guided search prints what the lesson shows', () => {
    const [random] = /function randomFrom[\s\S]*?\n}\n/.exec(snippet('const addsUp')) ?? [''];
    expect(LESSON).toContain(run(random + snippet('function guided')));
    // One saved file more after each letter, 4 places, 256 values.
    expect([1, 2, 3, 4].reduce((sum, files) => sum + files * 4 * 256, 0)).toBe(10_240);
    expect((256 ** 4 / 1e9).toFixed(1)).toBe('4.3');
  });

  test('the chance to hit the clock change', () => {
    const hit = (trips: number, chance: number) => 1 - (1 - chance) ** trips;
    expect(TEXT).toContain(`A year has ${YEAR.toLocaleString('en-GB')} minutes`);
    expect(TEXT).toContain(
      `one trip in ${Math.round(1 / oneInAYear).toLocaleString('en-GB')} contains it`,
    );
    expect(LESSON).toMatch(/\| 100 +\| 2\.3% +\|/);
    expect((hit(100, oneInAYear) * 100).toFixed(1)).toBe('2.3');
    expect(LESSON).toMatch(/\| 900 +\| 19% +\|/);
    expect((hit(900, oneInAYear) * 100).toFixed(0)).toBe('19');
    expect((100 - hit(900, oneInAYear) * 100).toFixed(0)).toBe('81');
    expect(LESSON).toMatch(/\| 13,100 +\| 95% +\|/);
    expect((hit(13_100, oneInAYear) * 100).toFixed(0)).toBe('95');

    // One in four near a change, half of those in autumn, and long enough to reach it.
    let reaches = 0;
    for (let before = 1; before <= 240; before++) reaches += (240 - before + 1) / 240 / 240;
    const directed = (1 / 4) * (1 / 2) * reaches;
    expect(Math.round(1 / directed)).toBe(16);
    expect(TEXT).toContain('one in 16 contains the autumn one');
    expect((hit(100, directed) * 100).toFixed(1)).toBe('99.8');
    expect(TEXT).toContain('finds it with 99.8%');
  });

  test('a clean night of 200,000 values', () => {
    expect(Math.round(200_000 / 3 / 1000)).toBe(67);
    expect((1 - 3 / 200_000) ** 200_000).toBeLessThan(0.05);
    expect(TEXT).toContain('1 in about 67,000');
  });

  test('the clocks in Spain in 2026', () => {
    expect(clock('2026-10-25T00:59Z')).toBe('02:59');
    expect(clock('2026-10-25T01:00Z')).toBe('02:00');
    expect(clock('2026-03-29T00:59Z')).toBe('01:59');
    expect(clock('2026-03-29T01:00Z')).toBe('03:00');
    expect(new Date('2026-10-25').getUTCDay()).toBe(0);
    expect(TEXT).toContain('Sunday 25 October: at 03:00 the clocks go back to 02:00');
    // Six hours after midnight, in the long night and in the short one.
    expect(clock('2026-10-24T22:00Z', 360)).toBe('05:00');
    expect(clock('2026-03-28T23:00Z', 360)).toBe('07:00');
  });

  test('the four found trips cost what the lesson expects', () => {
    const cases = [...LESSON.matchAll(/\['[^']+', '(2026-[^']+Z)', (\d+), ([\d_]+)\],/g)].map(
      ([, start = '', minutes = '', cents = '']) => ({
        start,
        minutes: Number(minutes),
        cents: Number(cents.replace('_', '')),
      }),
    );
    expect(cases).toHaveLength(4);
    for (const { start, minutes, cents } of cases) {
      expect(slowPrice(start, minutes), start).toBe(cents);
    }
  });

  test('the wrong prices, by the clock on the wall', () => {
    // 01:59 to 03:00 looks like 61 minutes, and 02:50 to 03:20 like 30.
    expect(((61 * 20) / 100).toFixed(2)).toBe('12.20');
    expect(clock('2026-10-25T00:50Z')).toBe('02:50');
    expect(clock('2026-10-25T00:50Z', 90)).toBe('03:20');
    expect(37 * ((60 * 20) / 100)).toBe(444);
    expect(LESSON).toContain('37 × €12 = **€444**');
  });

  test('the days of the scenario', () => {
    const day = (date: string) =>
      new Date(date).toLocaleDateString('en-GB', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        timeZone: 'UTC',
      });
    expect(day('2026-10-05').replace(',', '')).toBe('Monday 5 October');
    expect(day('2026-10-13').replace(',', '')).toBe('Tuesday 13 October');
    expect(25 - 13).toBe(12);
    expect(TEXT).toContain('twelve days before the 25th');
  });

  test('the numbers of the quiz', () => {
    // Question 1: 100 comparisons at 3 seconds
    expect((100 * 3) / 60).toBe(5);
    // Question 2: attempts, speed and lines
    expect((7.2e6 / 3600).toFixed(0)).toBe('2000');
    expect(Math.round(151e6 / 3600 / 1000)).toBe(42);
    expect(Math.round(149e6 / 3600 / 100)).toBe(414);
    expect(42_000 / 2_000).toBe(21);
    expect(((212 / 3960) * 100).toFixed(0)).toBe('5');
    expect(((3140 / 3900) * 100).toFixed(0)).toBe('81');
    expect(quiz.q2.modelAnswer).toContain('5% in place of 81%');
    // Question 3: eight hours at 20 a second, and in memory
    const requests = 8 * 3600 * 20;
    expect(quiz.q3.modelAnswer).toContain(
      `${requests.toLocaleString('en-GB')} requests, or ${(requests / 60).toLocaleString('en-GB')} for each route`,
    );
    expect(8 * 3600 * 1000).toBe(28_800_000);
  });

  test.each(['q2', 'q3'] as const)('the rubric of %s gives ten points', (question) => {
    expect(quiz[question].rubric.reduce((sum, item) => sum + item.points, 0)).toBe(10);
  });
});
