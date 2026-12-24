import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import quiz from '../quizzes/delivery-metrics';

// Every sourced figure here was checked against its source in December 2026.

const LESSON = readFileSync(
  new URL('../../content/lessons/testing-deployment/09-delivery-metrics.mdx', import.meta.url),
  'utf8',
);
const literal = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** The first table row that starts with the given text, as trimmed cells. */
function row(start: string): string[] {
  const line = LESSON.split('\n').find((l) => l.startsWith(`| ${start}`)) ?? '';
  return line
    .split('|')
    .slice(1, -1)
    .map((cell) => cell.trim());
}
const numbers = (start: string): number[] =>
  row(start)
    .slice(1)
    .map((cell) => Number.parseFloat(cell));
const share = (part: number, whole: number): string => ((100 * part) / whole).toFixed(1);

describe('Testing and deployment lesson 9 figures', () => {
  test.each([
    ['DORA’s delivery metrics (three for throughput, two for instability)', '5', 'dora-metrics'],
    [
      'Change fail rate of the “high” and the “medium” group in DORA’s 2024 report',
      '20% and 10%',
      'dora-report-2024',
    ],
    [
      'Throughput and stability with 25% more AI adoption, as estimated from DORA’s 2024 survey',
      '1.5% and 7.2% lower',
      'dora-report-2024',
    ],
    ['Team profiles in DORA’s 2025 report', '7', 'dora-report-2025'],
    [
      'Share of a four-week error budget that one incident may use before a review is due, in Google’s example policy',
      '20%',
      'sre-budget-policy',
    ],
  ])('%s', (label, value, source) => {
    expect(LESSON).toMatch(
      new RegExp(
        `label: ${literal(label)}\\n\\s+value: '${literal(value)}'\\n\\s+illustrative: false\\n\\s+sourceId: ${source}\\n`,
      ),
    );
  });

  test('recovery time belongs to throughput, and rework to instability', () => {
    expect(LESSON).toMatch(/\| Throughput +\| <Term id="change-lead-time">/);
    expect(LESSON).toMatch(/\| Throughput +\| Deployment frequency +\|/);
    expect(LESSON).toMatch(/\| Throughput +\| <Term id="failed-deployment-recovery-time">/);
    expect(LESSON).toMatch(/\| Instability +\| <Term id="change-fail-rate">/);
    expect(LESSON).toMatch(/\| Instability +\| <Term id="deployment-rework-rate">/);
  });

  test('the names changed in 2023 (recovery) and 2024 (rework)', () => {
    expect(LESSON).toContain('**2023: recovery.**');
    expect(LESSON).toContain('**2024: rework.**');
  });

  test('performance groups belong to 2024, and team profiles to 2025', () => {
    expect(LESSON).toMatch(
      /\*\*2024\.\*\* The answers fell into four groups: elite, high, medium and low\. But the “high” group had a change fail rate of 20%, and the slower “medium” group had 10%/,
    );
    expect(LESSON).toMatch(/\*\*2025\.\*\* The report describes seven team profiles/);
    expect(LESSON).toContain('together nearly 40% of the answers');
  });

  test('the AI findings keep their year, their direction and their kind', () => {
    expect(LESSON).toMatch(
      /\*\*2024\.\*\* With each 25% more AI adoption, the report estimates 1\.5% less throughput and 7\.2% less stability/,
    );
    expect(LESSON).toMatch(
      /\*\*2025\.\*\* The link with throughput is now positive\. The link with stability is still negative/,
    );
    expect(LESSON).toContain('The yearly figures are associations from surveys.');
  });

  test('the mean and the median of the ten changes', () => {
    const hours = [...Array.from({ length: 9 }, () => 2), 30 * 24];
    const mean = hours.reduce((a, b) => a + b, 0) / hours.length;
    expect(LESSON).toContain(`a mean of about ${mean.toFixed(0)} hours`);
  });

  test('the freeze: 20 changes a day for ten working days', () => {
    expect(LESSON).toContain(
      `merge 20 changes a day, a freeze of ten working days ends with ${String(20 * 10)} changes`,
    );
  });

  test('the scenario’s rates follow from its counts', () => {
    const deployments = numbers('Deployments ');
    const failed = numbers('Failed deployments ');
    const repairs = numbers('Unplanned repairs');
    expect(deployments).toEqual([60, 120, 90]);
    expect(failed).toEqual([6, 24, 7]);
    expect(repairs).toEqual([6, 30, 6]);
    // The same names start rows in other tables, so take the row with percentages.
    const rates = (name: string): string[] =>
      [...LESSON.matchAll(new RegExp(`^\\| ${name} +\\|(.*%.*)\\|$`, 'gm'))]
        .flatMap((m) => (m[1] ?? '').split('|'))
        .map((cell) => cell.trim());
    expect(rates('Change fail rate')).toEqual(
      deployments.map((n, i) => `${share(failed[i] ?? NaN, n)}%`),
    );
    expect(rates('Deployment rework rate')).toEqual(
      deployments.map((n, i) => `${share(repairs[i] ?? NaN, n)}%`),
    );
  });

  test('the doubled number hides that the work did not grow', () => {
    expect(LESSON).toContain('30 of the 120 deployments were repairs');
    expect(LESSON).toContain('38 were single texts or settings');
    expect(LESSON).toContain(
      `leaves ${String(120 - 30 - 38)} with ordinary work, against ${String(60 - 6)} in the quarter before`,
    );
    expect(LESSON).toContain(
      `among the other ${String(120 - 38)} deployments, which is ${((100 * 24) / (120 - 38)).toFixed(0)}%`,
    );
    expect((7 + 2) / 90).toBe(6 / 60);
  });

  test('the Friday failure, the followed change and the batch size', () => {
    expect(LESSON).toContain('breaks a quarter of the orders');
    expect(LESSON).toContain('going back takes 80 minutes');
    expect(LESSON).toContain(`about ${(300 * 0.25 * 80).toLocaleString('en-GB')} orders`);
    expect(LESSON).toMatch(
      /6 to finish the code, 40 waiting for a review, 1 in the pipeline, and 25/,
    );
    expect(6 + 40 + 1 + 25).toBe(72);
    expect(LESSON).toContain(`**${String(40 + 25)} of the 72 hours were waiting.**`);
    expect(LESSON).toContain(`210 changes went out in 60 deployments, so ${String(210 / 60)}`);
  });

  test('question 2: the join turns 15% into 5%', () => {
    const { prompt, modelAnswer } = quiz.q2;
    const lanes = [...prompt.matchAll(/^(Q\d) +(normal|fast) +(\d+) +(\d+) +(\d+) +(\d+)$/gm)].map(
      (m) => ({ quarter: m[1], n: [m[3], m[4], m[5], m[6]].map(Number) }),
    );
    const total = (quarter: string, column: number): number =>
      lanes.filter((l) => l.quarter === quarter).reduce((sum, l) => sum + (l.n[column] ?? NaN), 0);
    expect(lanes).toHaveLength(3);
    expect(share(total('Q2', 1), total('Q2', 0))).toBe('15.0');
    expect(share(total('Q3', 1), total('Q3', 0))).toBe('15.0');
    expect(share(total('Q2', 3), total('Q2', 2))).toBe('15.0');
    expect(share(total('Q3', 3), total('Q3', 2))).toBe('5.0');
    expect(modelAnswer).toContain(`3 of 56, about ${share(3, 56)}%`);
    expect(modelAnswer).toContain(`9 of 24, ${share(9, 24)}%`);
  });

  test('question 3: the shares and the queue behind the freeze', () => {
    const { modelAnswer } = quiz.q3;
    expect(modelAnswer).toContain(`4 of 310 changes, about ${share(4, 310)}%`);
    expect(modelAnswer).toContain(`about ${((100 * 24) / 108).toFixed(0)}% before the repairs`);
    expect(modelAnswer).toContain(`24 of 127 is about ${((100 * 24) / (108 + 19)).toFixed(0)}%`);
    expect(modelAnswer).toContain(`19 of 127, about ${((100 * 19) / (108 + 19)).toFixed(0)}%`);
    expect(Math.round((310 / (52 - 6)) * 6)).toBe(40);
    expect(310 * 1.4).toBeCloseTo(434);
  });
});
