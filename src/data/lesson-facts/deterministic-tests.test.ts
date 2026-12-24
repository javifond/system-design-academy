import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';

// Every sourced figure here was checked against its source in December 2026.

const LESSON = readFileSync(
  new URL('../../content/lessons/testing-deployment/02-deterministic-tests.mdx', import.meta.url),
  'utf8',
);
const literal = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const HOUR = 60 * 60 * 1000;

/** The table row whose first cell starts with the given text, as trimmed cells. */
function row(start: string): string[] {
  const line = LESSON.split('\n').find((l) => l.startsWith(`| ${start}`)) ?? '';
  return line
    .split('|')
    .slice(1, -1)
    .map((cell) => cell.trim());
}

/** The moment at which a clock in London shows this date and time. */
function london(day: string, time: string): number {
  const asUtc = Date.parse(`${day}T${time}:00Z`);
  const shown = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/London',
    hour: '2-digit',
    hourCycle: 'h23',
  });
  const summer = Number(shown.format(asUtc - HOUR)) === Number(time.slice(0, 2));
  return summer ? asUtc - HOUR : asUtc;
}

const STARTS = Array.from({ length: 14 }, (_, i) => `${String(i + 8).padStart(2, '0')}:00`);
/** The rule: a slot closes 14 hours before it starts, in London time. */
const open = (day: string, now: number): string[] =>
  STARTS.filter((start) => now < london(day, start) - 14 * HOUR);
/** The scenario’s faulty list, which reads the start time as UTC. */
const offered = (day: string, now: number): string[] =>
  STARTS.filter((start) => now < Date.parse(`${day}T${start}:00Z`) - 14 * HOUR);
const wrong = (day: string, now: number): string[] =>
  offered(day, now).filter((start) => !open(day, now).includes(start));

describe('Testing and deployment lesson 2 figures', () => {
  test.each([
    [
      'Google’s flaky rate in 2020, and the rate at which it says that tests begin to lose value',
      'About 0.15%, and 1%',
      'swe-book-testing',
    ],
    [
      'Share of small, medium and large tests at Google with a flaky run in one week, in 2017',
      '0.5%, 1.6% and 14%',
      'google-where',
    ],
    [
      'Causes in 161 repairs of flaky tests, for waiting, concurrency and test order',
      '74, 32 and 19',
      'flaky-study',
    ],
  ])('%s', (label, value, source) => {
    expect(LESSON).toMatch(
      new RegExp(
        `label: ${literal(label)}\\n\\s+value: '${literal(value)}'\\n\\s+illustrative: false\\n\\s+sourceId: ${source}\\n`,
      ),
    );
  });

  test.each([
    ['100 ', 100, 0.01, 1],
    ['1,000 | 0.1%', 1000, 0.001, 1],
    ['1,000 | 0.15%', 1000, 0.0015, 1],
    ['1,000 | 1%', 1000, 0.01, 3],
  ])('chance of a green run: %s', (start, tests, p, digits) => {
    const cells = row(start);
    expect(cells[2]).toBe(`${((1 - p) ** tests * 100).toFixed(digits)}%`);
    expect(cells[3]).toBe(`${((1 - p * p) ** tests * 100).toFixed(1)}%`);
  });

  test('the calculated numbers of the cheat sheet', () => {
    expect(LESSON).toContain(`value: '${(0.999 ** 1000 * 100).toFixed(1)}%'`);
    expect(LESSON).toContain(`value: '${String(14 ** 2 - 1)} in ${String(14 ** 2)}'`);
  });

  test('repeating a test that fails once in 100 runs', () => {
    expect(Math.round((1 - 0.99 ** 100) * 100)).toBe(63);
    expect(Math.round((1 - 0.99 ** 300) * 100)).toBe(95);
    expect(LESSON).toMatch(/with a chance of only 63%\. You need 300 for 95%/);
  });

  test('the study’s counts', () => {
    expect(LESSON).toMatch(/201 likely repairs of flaky tests in 51 Apache projects/);
    expect(LESSON).toMatch(/Of the 161 tests, 126 were flaky/);
    expect(LESSON).toMatch(/38 repairs changed the product as well as the test/);
    expect(LESSON).toMatch(/about 84% of the changes from pass to fail/);
  });

  test('settings keep the names of the current versions', () => {
    expect(LESSON).toContain("onUnhandledFrame: 'error'"); // Mock Service Worker 3
    expect(LESSON).toContain('failOnFlakyTests: true');
    expect(LESSON).toMatch(/five seconds by default <Cite id="playwright-assertions"/);
  });

  test('the first version of tomorrow() is wrong in the second and fourth case only', () => {
    const cases = [
      ...LESSON.matchAll(/'(2026-\d\d-\d\dT23:30Z|2026-01-15T22:30Z)', '([\d-]+)'\]/g),
    ];
    expect(cases).toHaveLength(4);
    const right = cases.map(
      ([, now = '', expected]) =>
        new Date(Date.parse(now) + 24 * HOUR).toISOString().slice(0, 10) === expected,
    );
    expect(right).toEqual([true, false, true, false]);
  });
});

describe('Testing and deployment lesson 2 scenario', () => {
  test.each([
    ['Until 17:59', '17:59', 14, 'None'],
    ['18:00 to 18:59', '18:00', 14, '08:00'],
    ['18:00 to 18:59', '18:59', 14, '08:00'],
    ['19:00 to 19:59', '19:30', 13, '09:00'],
    ['23:00 to 23:59', '23:59', 9, '13:00'],
  ])('%s: the table agrees with the code at %s', (start, time, count, slot) => {
    const now = london('2026-04-10', time);
    expect(offered('2026-04-11', now)).toHaveLength(count);
    expect(wrong('2026-04-11', now)).toEqual(slot === 'None' ? [] : [slot]);
    expect(row(start).slice(1)).toEqual([
      String(count),
      slot,
      slot === 'None' ? 'Never' : `1 in ${String(count)}`,
    ]);
  });

  test('the wrong slot is always the first one offered, and there is none in winter', () => {
    for (let hour = 18; hour < 24; hour++) {
      const time = `${String(hour)}:42`;
      const summer = london('2026-03-31', time);
      expect(wrong('2026-04-01', summer)).toEqual([offered('2026-04-01', summer)[0]]);
      expect(wrong('2026-02-18', london('2026-02-17', time))).toEqual([]);
    }
  });

  test('the fault begins on the evening before the clocks go forward', () => {
    expect(wrong('2026-03-28', london('2026-03-27', '18:42'))).toEqual([]);
    expect(wrong('2026-03-29', london('2026-03-28', '17:05'))).toEqual(['08:00']);
    expect(LESSON).toMatch(/every evening since Saturday 28 March/);
  });

  test('three of the five cases are red against the faulty list', () => {
    const cases = [...LESSON.matchAll(/'(2026-[\d-]+T[\d:]+Z)', '(2026-[\d-]+)', '(\d\d:00)'\]/g)];
    expect(cases).toHaveLength(5);
    for (const [, now = '', day = '', first] of cases) {
      expect(open(day, Date.parse(now))[0]).toBe(first);
    }
    const red = cases.map(
      ([, now = '', day = '', first]) => offered(day, Date.parse(now))[0] !== first,
    );
    expect(red).toEqual([false, true, false, true, true]);
  });

  test('weekdays, evening runs and refused customers', () => {
    const weekday = (day: string) =>
      new Intl.DateTimeFormat('en-GB', { weekday: 'long', timeZone: 'UTC' }).format(new Date(day));
    expect(
      ['2026-03-28', '2026-03-29', '2026-03-31', '2026-04-09', '2026-04-10'].map(weekday),
    ).toEqual(['Saturday', 'Sunday', 'Tuesday', 'Thursday', 'Friday']);

    const perRun = [14, 13, 12, 11, 10, 9].reduce((sum, n) => sum + 1 / n, 0) / 6;
    expect(Math.round(24 * perRun)).toBe(2);
    expect(LESSON).toMatch(/has run 24 times after 18:00\. <Illustrative \/> Two runs were flaky/);

    expect(LESSON).toMatch(/\*\*19:30:\*\* the repair is live/);
    const refused = 300 * 0.04 * 90;
    expect(LESSON).toContain(
      `about ${refused.toLocaleString('en-GB')} customers were refused. <Illustrative />`,
    );
  });
});
