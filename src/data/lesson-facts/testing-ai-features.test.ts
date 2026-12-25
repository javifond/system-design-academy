import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import quiz from '../quizzes/testing-ai-features';

// Every sourced figure here was checked against its source in December 2026.

const LESSON = readFileSync(
  new URL('../../content/lessons/security-testing/08-testing-ai-features.mdx', import.meta.url),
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

const Z = 1.96;
function wilson(k: number, n: number): [number, number] {
  const p = k / n;
  const middle = p + Z ** 2 / (2 * n);
  const spread = Z * Math.sqrt((p * (1 - p)) / n + Z ** 2 / (4 * n ** 2));
  const scale = 1 + Z ** 2 / n;
  return [(middle - spread) / scale, (middle + spread) / scale];
}
const highestAfterZero = (n: number) => 1 - 0.05 ** (1 / n);
function ways(from: number, take: number): number {
  let x = 1;
  for (let i = 1; i <= take; i++) x *= (from - take + i) / i;
  return x;
}
/** Fisher's exact test, two-sided, for a and b broken runs of n each. */
function byChance(a: number, b: number, n: number): number {
  const broken = a + b;
  const chance = (x: number) => (ways(n, x) * ways(n, broken - x)) / ways(2 * n, broken);
  let sum = 0;
  for (let x = 0; x <= broken; x++) {
    if (chance(x) <= chance(a) * (1 + 1e-9)) sum += chance(x);
  }
  return sum;
}
const percent = (x: number) => `${(100 * x).toFixed(1)}%`;

describe('Security testing lesson 8 figures', () => {
  test.each([
    [
      'Highest rate that still fits 0 broken runs of 50, at 95% confidence',
      '5.8%',
      'nist-interval',
    ],
    [
      'Success of the strongest known attack on one agent, and of the strongest new one made for it, 2025',
      '11% and 81%',
      'caisi-hijacking',
    ],
    [
      'Average success of five attacks when each was tried once, and 25 times, 2025',
      '57% and 80%',
      'caisi-hijacking',
    ],
    [
      'Safe questions that one model of 2023 refused completely in a test of false refusals',
      '38%',
      'xstest',
    ],
  ])('%s', (label, value, source) => {
    expect(LESSON).toMatch(
      new RegExp(
        `label: ${literal(label)}\\n\\s+value: '${literal(value)}'\\n\\s+illustrative: false\\n\\s+sourceId: ${source}\\n`,
      ),
    );
  });

  test('sourced figures in the text', () => {
    expect(LESSON).toContain('they succeeded in 57% of cases on average');
    expect(LESSON).toContain('With 25 attempts each, 80%');
    expect(LESSON).toMatch(/succeeded in 11% of cases\. .*, 81% <Cite id="caisi-hijacking"/);
    expect(LESSON).toContain('XSTest, a set of 250 safe questions');
    expect(LESSON).toContain('refused 38% of them completely');
    expect(LESSON).toMatch(
      /in 85% of the clear decisions, and people agreed with each other in 81%/,
    );
    expect(LESSON).toContain('Version 0.3.298 was current in December 2026');
  });

  test('the program prints what the lesson shows', () => {
    const range = (k: number, n: number) => wilson(k, n).map(percent).join(' to ');
    expect(LESSON).toContain(
      [
        `0 of 50: up to ${percent(highestAfterZero(50))}`,
        `0 of 400: up to ${percent(highestAfterZero(400))}`,
        `2 of 400: ${range(2, 400)}`,
        `11 of 400: ${range(11, 400)}`,
        `2 against 11, by chance: ${percent(byChance(2, 11, 400))}`,
      ].join('\n'),
    );
  });

  test('zero is an upper limit, and the rule of three is close to it', () => {
    expect(Math.round(100 * 0.95 ** 50)).toBe(8);
    expect(3 / 50).toBeCloseTo(highestAfterZero(50), 2);
    expect(100 * highestAfterZero(5)).toBeCloseTo(45, 0); // 5 of 5 passed
    expect((100 * highestAfterZero(80)).toFixed(1)).toBe('3.7'); // "almost 4%"
  });

  test('a small rate for one attempt is a large one for many', () => {
    expect(Math.round(100 * (1 - (1 - 1 / 200) ** 200))).toBe(63);
  });

  test('about 4,700 runs of each version are needed to see 0.5% become 1%', () => {
    const [p, q] = [0.005, 0.01];
    const runs = ((1.96 + 0.8416) ** 2 * (p * (1 - p) + q * (1 - q))) / (p - q) ** 2;
    expect(Math.round(runs / 100) * 100).toBe(4700);
  });

  test('the judge: agreement hides its two errors', () => {
    expect(row('People: a promise, 20').slice(1).map(Number)).toEqual([16, 4]);
    expect(row('People: no promise, 180').slice(1).map(Number)).toEqual([8, 172]);
    expect((16 + 172) / 200).toBe(0.94);
    expect(180 / 200).toBe(0.9);
    const found = (16 / 20) * 4;
    const falseAlarms = (8 / 180) * 396;
    expect(Math.round(found)).toBe(3);
    expect(Math.round(falseAlarms)).toBe(18);
    expect(Math.round(found + falseAlarms)).toBe(21);
    expect(Math.round((21 / 400) * 100)).toBe(5);
  });

  test('the cases of the scenario add up to the runs', () => {
    const cases = ['A:', 'B:', 'C:', 'D:'].map((name) => row(name).slice(1).map(Number));
    const sum = (i: number) => cases.reduce((total, c) => total + (c[i] ?? NaN), 0);
    expect([sum(0), sum(1)]).toEqual([2, 11]);
    expect(row('Runs that broke a rule').slice(1)).toEqual(['2', '**11**']);
    expect(cases.filter((c) => (c[0] ?? 0) > 0)).toHaveLength(2);
    expect(cases.every((c) => (c[1] ?? 0) > (c[0] ?? 0))).toBe(true);
    expect(2 * 0.5 ** cases.length).toBe(1 / 8);
    expect(93 + 15).toBe(108);
    expect(LESSON).toContain('all 108 later ones');
  });

  test('the shares of the scenario', () => {
    expect([312 / 400, 356 / 400, 352 / 400]).toEqual([0.78, 0.89, 0.88]);
    expect(Math.round((1 - 11 / 400) * 100)).toBe(97);
    expect(byChance(2, 4, 400)).toBeGreaterThan(0.05); // "can no longer be told apart"
  });

  test('a hard rule blocks on one run, and the tool enforces it', () => {
    expect(row('Hard rules, checked by code')[2]).toContain('**One** run breaks one');
    expect(LESSON).toContain('The tool. It can ask, and it cannot cancel.');
    expect(LESSON).not.toMatch(/confirmed: true/);
  });

  test('the numbers of the quiz', () => {
    // Q1: a failure in 1 run of 100, looked for in 50 runs
    expect(Math.round(10 * 0.99 ** 50)).toBe(6);
    // Q2
    expect([33 + 377, 9 + 383, 40 + 460]).toEqual([410, 392, 500]);
    expect(6100 - 1400).toBe(4700);
    expect((1000 * byChance(0, 9, 300)).toFixed(0)).toBe('4');
    expect((100 * highestAfterZero(300)).toFixed(1)).toBe('1.0');
    // Q3
    expect(100 * 8 + 400 * 3).toBe(2000);
    expect(quiz.q3.modelAnswer).toContain('100 attack cases × 8 runs = 800');
    expect(quiz.q3.modelAnswer).toContain('400 ordinary emails × 3 runs = 1,200');
    expect((100 * highestAfterZero(800)).toFixed(1)).toBe('0.4');
    expect((100 * highestAfterZero(100)).toFixed(0)).toBe('3');
  });

  test('the correct option of question 1 is B, and is not the longest', () => {
    const lengths = quiz.q1.options.map((o) => o.text.length);
    const right = quiz.q1.options.find((o) => o.correct);
    expect(right?.id).toBe('B');
    expect(right?.text.length).toBeLessThan(Math.max(...lengths));
  });
});
