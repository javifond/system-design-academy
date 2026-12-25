import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import quiz from '../quizzes/access-and-logic-testing';

// Every sourced figure and quotation here was checked against its source in December 2026.

const LESSON = readFileSync(
  new URL(
    '../../content/lessons/security-testing/04-access-and-logic-testing.mdx',
    import.meta.url,
  ),
  'utf8',
);
const literal = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const euro = (amount: number): string => `€${amount.toLocaleString('en-GB')}`;

describe('Security testing lesson 4 figures', () => {
  test.each([
    ['Weaknesses that CWE groups under “Business Logic Errors”, in version 5.1', '8', 'cwe-840'],
    [
      'Time that npm needed to repair a flaw in its access checks, after the report in November 2021',
      'Within 6 hours',
      'npm-2021',
    ],
  ])('%s', (label, value, source) => {
    expect(LESSON).toMatch(
      new RegExp(
        `label: ${literal(label)}\\n\\s+value: '${literal(value)}'\\n\\s+illustrative: false\\n\\s+sourceId: ${source}\\n`,
      ),
    );
  });

  test.each([
    [
      'matrix-cheatsheet',
      'most of the problems with authorizations occur because features are added/modified in updated releases without determining their effect on the application’s authorizations',
    ],
    ['wstg-authz', 'Register or generate two users with identical privileges'],
    ['npm-2021', 'based on the contents of the uploaded package file'],
    [
      'cwe-840',
      'can be difficult to find automatically, since they typically involve legitimate use of the application’s functionality',
    ],
    ['wstg-logic', 'This type of vulnerability cannot be detected by a vulnerability scanner'],
    ['top10-a06', 'An insecure design cannot be fixed by a perfect implementation'],
    ['asvs-logic', 'including both per-user and globally across the application'],
    ['caa-bug', 'would pick one domain name and check it N times'],
    [
      'wstg-inventory',
      'A temporary hold is not necessarily a vulnerability if it follows the intended policy, expires within a reasonable period, and does not allow disproportionate allocation',
    ],
    ['abuse-cheatsheet', 'abuse cases are rarely used in practice'],
  ])('quotes %s word for word', (source, quote) => {
    const cited = new RegExp(`“${literal(quote)}”[^<]*<Cite id="${source}" />`);
    expect(LESSON.replace(/\s+/g, ' ')).toMatch(cited);
  });

  test('npm: GitHub vouches only for the time that its records cover', () => {
    expect(LESSON).toContain('with high confidence, back to September 2020');
  });

  test('Let’s Encrypt looks again after 8 hours, not after 30 days', () => {
    expect(LESSON).toContain('at most 8 hours before it issues');
    expect(LESSON).toContain('**two names and more than 8 hours**');
  });

  test('a 401 or a 500 is never accepted as a refusal', () => {
    expect(LESSON).toContain('const STATUS = { allow: [200, 204], forbid: [403], hide: [404] };');
  });

  test('one more row makes twelve more tests, and the scenario has 780', () => {
    expect(3 * 2 * 2).toBe(12);
    expect(LESSON).toContain('twelve more tests appear');
    expect(39 * 5 * 2 * 2).toBe(780);
    expect(LESSON).toContain('39 routes × 5 roles × 2 accounts × 2 targets are 780 tests');
    expect(LESSON).toContain('778 pass, and two fail');
  });

  test('eight holds of 90 minutes block a car from 08:00 to 20:00', () => {
    expect(8 + (8 * 90) / 60).toBe(20);
    expect(LESSON).toContain('After eight rounds it is 20:00. The car was blocked for 12 hours');
  });

  test('the cost of the cancellation rule', () => {
    const lost = euro(5200 * 0.25 * 8);
    expect(LESSON).toContain(`5,200 × 0.25 × €8 = **${lost}**`);
    expect(LESSON).toContain(`value: '${lost}'`);
  });

  test('the numbers of the quiz', () => {
    const tests = 150 * 6 * 2;
    expect(tests).toBe(1800);
    expect((tests * 4) / 10 / 60).toBe(12);
    expect(tests / 10 / 60).toBe(3);
    expect(((tests * 2) / 3) * 4).toBe(8 * 60 * 10);

    expect(112 * 5 * 2).toBe(1120);
    expect(1118 + 2).toBe(1120);
    expect(1104 + 16).toBe(1120);
    expect(14 + 196 + 350).toBe(1120 / 2);
    expect(0 + 196 + 364).toBe(1120 / 2);

    expect(quiz.q3.modelAnswer).toContain(`10 × €20 = **${euro(10 * 20)} a month**`);
  });
});
