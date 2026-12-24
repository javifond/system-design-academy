import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import quiz from '../quizzes/application-profiling';

// Every sourced figure here was checked against its source in December 2026.
// The measured figures come from one laptop, with Node.js 24.19 and Ajv 8.20.

const LESSON = readFileSync(
  new URL('../../content/lessons/performance-finops/02-application-profiling.mdx', import.meta.url),
  'utf8',
);

/** The cells of the first table row, from the given text on, whose first cell starts with the text. */
function row(start: string, after = ''): string[] {
  const part = LESSON.slice(LESSON.indexOf(after));
  const line = part.split('\n').find((l) => l.startsWith(`| ${start}`)) ?? '';
  return line
    .split('|')
    .slice(1, -1)
    .map((cell) => cell.trim());
}

const usd = (amount: number): string => `$${amount.toLocaleString('en-US')}`;
const median = (values: number[]): number =>
  values.toSorted((a, b) => a - b)[Math.floor(values.length / 2)] ?? NaN;
/** Processor time for each request, in milliseconds. */
const perRequest = (cores: number, requestsPerSecond: number): number =>
  (cores * 1_000) / requestsPerSecond;

const SCENARIO = '## Production scenario';

describe('Performance and FinOps lesson 2: sourced figures', () => {
  test('Discord: a forced collection every two minutes, in the Go of that time', () => {
    expect(LESSON).toContain('Go forced a collection at least every two minutes');
    expect(LESSON).toContain('It was Go 1.9.2; they also tried 1.8 and 1.10.');
    expect(LESSON).toContain('to 8 million entries');
    expect(LESSON).toContain('“rewrite everything in rust just because”');
  });

  test('Node.js: sampling interval, delay resolution and the cost of a snapshot', () => {
    expect(LESSON).toContain('once every 1,000 microseconds');
    expect(LESSON).toContain('one sample every 10 ms');
    expect(LESSON).toContain('needs memory of about twice the heap');
    expect(LESSON).toContain('Node.js 24.19 added an option');
  });

  test('flame graphs: the order is alphabetical, and never time', () => {
    expect(LESSON).toContain('Left to right is not time.** The order is alphabetical');
    expect(['buildValidator', 'summariseClass'].toSorted()[0]).toBe('buildValidator');
  });

  test('the Java study: misleading in up to 16% of comparisons', () => {
    expect(LESSON).toContain('misleading in up to 16% of comparisons');
  });
});

describe('Performance and FinOps lesson 2: measured figures and sums', () => {
  test('processor time for each request', () => {
    expect(perRequest(0.4, 50)).toBe(8);
    expect(LESSON).toContain(`${String(120 - perRequest(0.4, 50))} ms of it is waiting`);
  });

  test('four calculations and four waits: threads shorten the time only for the first', () => {
    expect(4 * 0.85).toBeCloseTo(3.4, 5);
    expect(4 * 0.3).toBeCloseTo(1.2, 5);
    expect(row('Started together with')[1]).toBe(row('One after another')[1]);
    expect(row('In four worker threads')[2]).toBe(row('Started together with')[2]);
  });

  test('the flame graph is drawn to scale', () => {
    const lines = LESSON.split('\n');
    const base = lines.find((l) => l.startsWith('|handleReport 92%')) ?? '';
    const split = lines.find((l) => l.startsWith('|buildValidator 29%')) ?? '';
    const [, handle = ''] = base.split('|');
    const [, validator = '', summary = ''] = split.split('|');
    const columnsPerPercent = (handle.length + 1) / 92;
    expect((validator.length + 1) / columnsPerPercent).toBeCloseTo(29, -1);
    expect((summary.length + 1) / columnsPerPercent).toBeCloseTo(62, -1);
    expect(29 + 62).toBeLessThanOrEqual(92);
  });

  test('a quarter of the validator samples stood on the caller', () => {
    expect((29.4 - 22.1) / 29.4).toBeCloseTo(0.25, 2);
  });

  test('one long callback: 36 of 200 requests are 18%', () => {
    expect((36 / 200) * 100).toBe(18);
    expect(LESSON).toContain('36 of the 200 requests waited more than 20 ms');
    expect(LESSON).toContain('18% of the requests had suffered');
  });

  test('spare memory: the first 30 MB save more than half, the next 300 hardly anything', () => {
    const seconds = (limit: string): number => parseFloat(row(`${limit} MB`)[2] ?? '');
    expect(1 - seconds('100') / seconds('70')).toBeGreaterThan(0.5);
    expect(seconds('300') - seconds('600')).toBeCloseTo(0.3, 5);
    expect((600 - 300) / (100 - 70)).toBe(10);
  });

  test('five pairs: the medians, the fall and ranges that do not overlap', () => {
    const before = [6.64, 6.58, 6.63, 6.84, 6.67];
    const after = [4.74, 4.75, 4.44, 4.64, 4.86];
    expect(LESSON).toContain(before.map((ms) => ms.toFixed(2)).join('  '));
    expect(LESSON).toContain(after.map((ms) => ms.toFixed(2)).join('  '));
    expect(median(before)).toBe(6.64);
    expect(median(after)).toBe(4.74);
    expect(Math.round((1 - median(after) / median(before)) * 100)).toBe(29);
    expect(Math.min(...before)).toBeGreaterThan(Math.max(...after));
  });

  test('the scenario: from 50 to 35 ms, and from 460 copies to 322', () => {
    const [cores, peak, copies, nodes] = [276, 5_520, 460, 82];
    const old = perRequest(cores, peak);
    expect(old).toBe(50);
    const fixed = old * (1 - 0.3);
    expect(fixed).toBeCloseTo(35, 5);
    expect((cores / copies) * 100).toBeCloseTo(60, 5);
    const use = ((fixed * peak) / 1_000 / copies) * 100;
    expect(use).toBeCloseTo(42, 5);
    const needed = Math.round((copies * use) / 60);
    expect(needed).toBe(322);
    expect(LESSON).toContain('322, which is 460 × 42 ÷ 60');
    expect(LESSON).toContain(`${String(copies - needed)} more copies`);
    // The nodes of Lesson 5: m8i.4xlarge for 720 hours, with 14 copies on each.
    const node = 720 * 0.84672;
    expect(Math.round(node / 10) * 10).toBe(610);
    const emptied = Math.round((copies - needed) / 14);
    expect(emptied).toBe(10);
    expect(row('Nodes, all services').slice(1)).toEqual([
      String(nodes),
      String(nodes),
      String(nodes - emptied),
    ]);
    const rounded = (amount: number): number => Math.round(amount / 1_000) * 1_000;
    expect(rounded(nodes * node)).toBe(50_000);
    expect(rounded(emptied * node)).toBe(6_000);
    expect(row('**Services line**').slice(1)).toEqual([
      usd(50_000),
      `**${usd(50_000)}**`,
      `**${usd(rounded((nodes - emptied) * node))}**`,
    ]);
  });

  test('the scenario: ceiling, shares and payback', () => {
    const saved = 50_000 * 0.4 * 0.3;
    expect(saved).toBe(6_000);
    expect(LESSON.slice(LESSON.indexOf(SCENARIO))).toContain(
      `**${usd(saved)} a month: ${String((saved / 50_000) * 100)}% of the services line, and ${String((saved / 240_000) * 100)}% of the whole bill`,
    );
    expect(3 * (12_000 / 20)).toBe(1_800);
    expect((1_800 / saved) * 30).toBe(9);
  });
});

describe('Performance and FinOps lesson 2: quiz sums', () => {
  test('question 1: only the workers free the event loop', () => {
    const long = 40 * 0.02 * 600;
    const short = 40 * 0.98 * 5;
    expect(long).toBeCloseTo(480, 5);
    expect(short).toBeCloseTo(196, 5);
    expect(long / 2 / 1_000).toBeCloseTo(0.24, 5);
    expect(quiz.q1.options.find((option) => option.correct)?.id).toBe('C');
  });

  test('question 2: the extract adds up, and points to one line', () => {
    const sum = (amounts: number[]): number => amounts.reduce((a, b) => a + b, 0);
    expect(sum([12_000, 9_000, 8_000, 5_000, 4_000, 2_000])).toBe(40_000);
    expect(sum([19_600, 9_200, 8_000, 5_100, 4_100, 2_000])).toBe(48_000);
    expect(48_000 / 40_000).toBe(1.2);
    expect(918 / 900).toBe(1.02);
    expect(7_600 / 8_000).toBe(0.95);
    expect(Math.round(12_000 * 1.02 * 1.6)).toBe(19_584);
    expect(19_600 - 12_000 * 1.02).toBe(7_360);
    expect(Math.round(7_360 / 30)).toBe(245);
  });

  test('question 2: only garbage collection grew, by as much as the room shrank', () => {
    const october = [5, 60, 20, 15].map((share) => (share / 100) * 10);
    const november = [41, 37, 13, 9].map((share) => (share / 100) * 16);
    expect(october.map((ms) => ms.toFixed(1))).toEqual(['0.5', '6.0', '2.0', '1.5']);
    expect(november.map((ms) => ms.toFixed(1))).toEqual(['6.6', '5.9', '2.1', '1.4']);
    expect((1_400 - 640) / (700 - 640)).toBeCloseTo(12.7, 1);
    expect((0.5 * 760) / (1_000 - 640)).toBeCloseTo(1.1, 1);
  });

  test('question 3: two cheap ideas reach the sum, and shrink the rewrite', () => {
    const memory = 18_000 * 0.09;
    const scores = 18_000 * 0.25;
    expect(memory - 700).toBe(920);
    expect(scores + memory - 700).toBe(5_420);
    expect(18_000 * (1 - 50 / 75)).toBeCloseTo(6_000, 5);
    expect(60_000 / 9_000).toBeCloseTo(6.7, 1);
    const left = 18_000 - memory - scores;
    expect(left).toBe(11_880);
    expect(60_000 / (left / 2)).toBeCloseTo(10.1, 1);
  });
});
