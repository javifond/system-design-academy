import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import quiz from '../quizzes/unit-economics';

// Every sourced figure here was checked against its source in December 2026.

const LESSON = readFileSync(
  new URL('../../content/lessons/performance-finops/01-unit-economics.mdx', import.meta.url),
  'utf8',
);

/** The first table row, from the given heading on, whose first cell starts with the text. */
function row(start: string, after = ''): string[] {
  const part = LESSON.slice(LESSON.indexOf(after));
  const line = part.split('\n').find((l) => l.startsWith(`| ${start}`)) ?? '';
  return line
    .split('|')
    .slice(1, -1)
    .map((cell) => cell.trim());
}

const usd = (amount: number, digits = 0): string =>
  `$${amount.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
const speedUp = (p: number, s: number): number => 1 / (1 - p + p / s);

const BILL = 240_000;
const SCHOOLS = 3_000;

describe('Performance and FinOps lesson 1 figures', () => {
  test('Amdahl’s paper is quoted for its 40%, and not for a formula', () => {
    expect(LESSON).toMatch(/40% of the instructions were housekeeping/);
    expect(LESSON).toContain('The paper has no formula.');
  });

  test('the cost of a school fell although the bill rose', () => {
    const [, before, now, change] = row('**Cost of a school**');
    expect(before).toBe(`**${usd(200_000 / 2_400, 2)}**`);
    expect(now).toBe(`**${usd(BILL / SCHOOLS, 2)}**`);
    expect(change).toBe(`**−${((1 - 80 / (200_000 / 2_400)) * 100).toFixed(0)}%**`);
  });

  test.each([
    ['Video delivery ', 40_000, 38_000],
    ['AI feedback ', 12_000, 24_000],
    ['Test environments ', 5_000, 15_000],
  ])('%sis divided by the schools of each year', (line, before, now) => {
    expect(row(line)[3]).toBe(`${usd(before / 2_400, 2)} → ${usd(now / SCHOOLS, 2)}`);
  });

  test('an essay costs the same in both years, and only the number grew', () => {
    expect(12_000 / 0.04 / 2_400).toBe(125);
    expect(24_000 / 0.04 / SCHOOLS).toBe(200);
    expect(row('AI feedback ')[4]).toContain('125 essays in each school, now 200');
  });

  test('the cost of 1,000 requests follows from the bill', () => {
    expect(LESSON).toContain(`**${usd((50_000 / 400e6) * 1_000, 3)} for 1,000 requests.**`);
    expect(LESSON).toContain(`**${usd(((50_000 * 0.4) / 250e6) * 1_000, 2)} for 1,000 requests.**`);
  });

  test('variable and fixed lines add up to the bill, and give the marginal cost', () => {
    const variable = 38_000 + 24_000 + 23_000 + 20_000 + 18_000 + 14_000;
    const fixed = 50_000 + 30_000 + 15_000 + 8_000;
    expect(variable + fixed).toBe(BILL);
    expect(LESSON).toContain(`${usd(variable)} ÷ 3,000 = ${usd(variable / SCHOOLS, 2)}`);
    expect(LESSON).toContain(`**${usd(fixed)}**`);
    expect(55 - variable / SCHOOLS).toBeCloseTo(9.33, 2);
  });

  test.each([5, 30, 60, 95])('the ceiling for a part with %i%% of the total', (percent) => {
    const p = percent / 100;
    expect(row(`${String(percent)}% of the total`).slice(1)).toEqual([
      speedUp(p, 2).toFixed(2),
      speedUp(p, 10).toFixed(2),
      `**${speedUp(p, Infinity).toFixed(2)}**`,
    ]);
  });

  test('the planning page: a faster template against loading in parallel', () => {
    const loads = [140, 230, 150];
    const inSequence = loads.reduce((sum, ms) => sum + ms, 0);
    const total = inSequence + 96 + 184;
    expect(total).toBe(800);
    expect(inSequence / total).toBe(0.65);
    const fasterTemplate = total - 96 + 96 / 3;
    expect(LESSON).toContain(`The page would take ${String(fasterTemplate)} ms, 8% less`);
    const together = total - inSequence + Math.max(...loads);
    expect(LESSON).toContain(`The page takes ${String(together)} ms, 36% less`);
    expect(Math.round((1 - together / total) * 100)).toBe(36);
    expect(LESSON).toContain(`Teachers wait ${String(total - together)} ms less`);
  });

  test('the scenario: ceiling of the rewrite, and what was really saved', () => {
    const rewrite = 50_000 * 0.08 * 0.5;
    expect(rewrite).toBe(2_000);
    expect((rewrite / BILL) * 100).toBeCloseTo(0.8, 1);
    expect((8 * 12_000) / rewrite).toBe(48);
    const saved = 45 * 200;
    expect(75 * 200).toBe(15_000);
    expect(row('Test environments ', '## Production scenario').slice(1)).toEqual([
      '$15,000',
      usd(15_000 - saved),
      '$9,000: 60% of the line',
    ]);
    expect(row('The whole bill')[2]).toBe(usd(BILL - saved));
    expect(row('The whole bill')[3]).toBe(`${((saved / BILL) * 100).toFixed(2)}% of the bill`);
    expect(row('Cost of a school ', '## Production scenario')[2]).toBe(
      usd((BILL - saved) / SCHOOLS, 2),
    );
  });

  test('question 1: the correct option saves the most that leaves the bill', () => {
    const saves = { A: 9_000 * 0.8, B: 36_000 * 0.25, C: 0, D: 18_000 * 0.3 };
    expect(36_000 + 27_000 + 9_000 + 18_000).toBe(90_000);
    const best = quiz.q1.options.find((option) => option.correct)?.id;
    expect(best).toBe('B');
    expect(Math.max(...Object.values(saves))).toBe(saves.B);
  });

  test('question 2: the extract adds up, and points to one line', () => {
    const october = [21_000, 14_000, 6_000, 3_000, 4_000, 7_000];
    const november = [21_400, 14_000, 6_100, 15_300, 4_100, 7_100];
    const sum = (amounts: number[]): number => amounts.reduce((a, b) => a + b, 0);
    expect(sum(october)).toBe(55_000);
    expect(sum(november)).toBe(68_000);
    expect(Math.round((13_000 / 55_000) * 100)).toBe(24);
    expect(Math.round((12_300 / 13_000) * 100)).toBe(95);
    expect(3_000 / 0.002 / 500_000).toBe(3);
    expect(15_300 / 0.002 / 510_000).toBe(15);
    // The extra lookups fall only on the days after the release that caused them.
    const extra = 15_300 - 3_060;
    const after = [4, 12, 20].map((day) => {
      const days = 30 - day + 1;
      return { lookups: 3 + extra / 0.002 / days / (510_000 / 30), dollars: extra / days };
    });
    expect(after.map(({ lookups }) => Math.round(lookups))).toEqual([16, 22, 36]);
    expect(after.map(({ dollars }) => Math.round(dollars))).toEqual([453, 644, 1_113]);
  });

  test('question 3: losing a zone is safe today, and not with a third fewer servers', () => {
    expect((45 * 3) / 2).toBe(67.5);
    expect((((45 * 3) / 2) * 3) / 2).toBeCloseTo(101.25, 2);
    expect(30 * 24 * 60 * 0.001).toBeCloseTo(43.2, 1);
    expect(18_000 / 4_500).toBe(4);
    expect((300 * 1.6) / 60).toBe(8);
  });
});
