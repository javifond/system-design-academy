import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import quiz from '../quizzes/security-testing-methods';

// Every sourced figure here was checked against its source in December 2026.

const LESSON = readFileSync(
  new URL(
    '../../content/lessons/security-testing/01-security-testing-methods.mdx',
    import.meta.url,
  ),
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

// The invented release with ten flaws, as in the lesson's snippet.
const METHODS = {
  scanner: { real: [1, 2, 3, 4], falseAlarms: 36, hours: 4 },
  person: { real: [3, 4, 5, 6, 7, 8], falseAlarms: 2, hours: 32 },
  agent: { real: [2, 3, 5, 9], falseAlarms: 16, hours: 10 },
};
type Method = keyof typeof METHODS;

describe('Security testing lesson 1 figures', () => {
  test.each([
    [
      'Of 71 vulnerabilities reported in curl after its 2016 audit, those that were already in the audited version',
      '42',
      'curl-audit',
    ],
    [
      'Share of security reports to curl that were confirmed, in 2025 and in April 2026',
      'below 5%, then 15 to 16%',
      'curl-chaos',
    ],
    [
      'Time that a serious flaw stayed undiscovered in curl’s released code',
      '1,315 days',
      'curl-overflow',
    ],
    [
      'Alerts that were real in one study, for two dynamic scanners on the same application',
      '95% and 9%',
      'elder',
    ],
  ])('%s', (label, value, source) => {
    expect(LESSON).toMatch(
      new RegExp(
        `label: ${literal(label)}\\n\\s+value: '${literal(value)}'\\n\\s+illustrative: false\\n\\s+sourceId: ${source}\\n`,
      ),
    );
  });

  test('the two dynamic scanners, from the study’s table 3', () => {
    expect(Math.round(((550 - 28) / 550) * 100)).toBe(95);
    expect(Math.round(((2862 - 2597) / 2862) * 100)).toBe(9);
    expect(LESSON).toContain('Of the first one’s alerts, 95% were real. Of the second one’s, 9%');
  });

  test('vulnerabilities that one way alone found, from the study’s table 5', () => {
    expect(row('Static analysis')[1]).toBe('822');
    expect(row('People who explore')[1]).toBe('157');
    expect(row('Dynamic scanning')[1]).toBe('13');
    expect(row('People who follow')[1]).toBe('11');
    expect(LESSON).toContain('Only **one** vulnerability was found by all four');
  });

  test('what the audits of curl did not find', () => {
    expect(LESSON).toContain('in 2016, and again in 2022, with 380 hours planned');
    expect(LESSON).toContain('Between the two, 71 more vulnerabilities were reported');
    expect(LESSON).toContain('“42 of those even existed in the version that was audited in 2016');
    expect(LESSON).toContain('for 1,315 days');
  });

  test('the versions of the standards', () => {
    expect(LESSON).toContain('Application Security Verification Standard, 5.0.0 from May 2025');
    expect(LESSON).toContain('In December 2026, version 1.2 is still a draft');
    expect(LESSON).toContain('version 4.2 is still its newest numbered release in December 2026');
  });

  test.each([
    ['Scanner', 'scanner', 6],
    ['Agent', 'agent', 30],
    ['Person', 'person', undefined],
  ] as const)('the row of the %s adds up', (label, name, minutes) => {
    const { real, falseAlarms, hours } = METHODS[name];
    const entries = real.length + falseAlarms;
    // The simile and the scenario also have rows for these three, so match the first cells.
    const line = LESSON.split('\n').find((l) =>
      new RegExp(`^\\| ${label}\\s+\\| ${String(entries)}\\s+\\|`).test(l),
    );
    const cells = (line ?? '').split('|').map((cell) => cell.trim());
    expect(cells.slice(3, 6)).toEqual([
      String(real.length),
      String(falseAlarms),
      String(10 - real.length),
    ]);
    expect(cells[6]).toMatch(new RegExp(`^${String(hours)}:`));
    expect(cells[7]).toBe((hours / real.length).toFixed(1));
    if (minutes !== undefined) expect((entries * minutes) / 60).toBe(hours);
  });

  test('the printed plans are what the snippet prints', () => {
    const plan = (...names: Method[]) => {
      const found = new Set(names.flatMap((name) => METHODS[name].real));
      const hours = names.reduce((sum, name) => sum + METHODS[name].hours, 0);
      return `${names.join(' + ')}: ${String(found.size)} flaws in ${String(hours)} hours`;
    };
    for (const names of [
      ['scanner'],
      ['person'],
      ['scanner', 'agent'],
      ['scanner', 'person'],
      ['person', 'agent'],
      ['scanner', 'person', 'agent'],
    ] as Method[][]) {
      expect(LESSON).toContain(`\n${plan(...names)}\n`);
    }
    for (const [name, { real, falseAlarms, hours }] of Object.entries(METHODS)) {
      expect(LESSON).toContain(
        `${name}: { real: [${real.join(', ')}], falseAlarms: ${String(falseAlarms)}, hours: ${String(hours)} }`,
      );
    }
    expect((36 / 40) * 100).toBe(90);
  });

  test('the age of a yearly report', () => {
    expect((20 * 52) / 2).toBe(520);
    expect(LESSON).toContain('which is 520 releases');
  });

  test('the dates and the guarantee in the scenario', () => {
    const day = (date: string) => new Date(`${date}T00:00:00Z`).getUTCDay();
    expect(day('2026-09-07')).toBe(1); // Monday
    expect(day('2026-09-11')).toBe(5); // Friday
    expect(day('2026-09-15')).toBe(2); // Tuesday
    expect(day('2026-10-05')).toBe(1); // Monday
    const days = 30 - 15 + 1;
    expect(LESSON).toContain(
      `25 vans × 18 euros × ${String(days)} days is **${(25 * 18 * days).toLocaleString('en-GB')} euros**`,
    );
  });

  test('the numbers of the quiz', () => {
    expect(98 + 304).toBe(402);
    expect(quiz.q2.prompt).toContain('GET /orders/{id}                402     98    304      0');
    expect(quiz.q2.modelAnswer).toContain('98 were shown, and 304 were refused');
    expect(12 + 3 + 5).toBe(20);
    expect(quiz.q3.modelAnswer).toContain('12 + 3 + 5 = 20 days');
    for (const { rubric } of [quiz.q2, quiz.q3]) {
      expect(rubric.reduce((sum, item) => sum + item.points, 0)).toBe(10);
    }
  });
});
