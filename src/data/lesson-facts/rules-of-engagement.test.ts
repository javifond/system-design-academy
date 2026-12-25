import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import quiz from '../quizzes/rules-of-engagement';

// Every sourced figure and quotation here was checked against its source in December 2026.

const LESSON = readFileSync(
  new URL('../../content/lessons/security-testing/02-rules-of-engagement.mdx', import.meta.url),
  'utf8',
);
const literal = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const uk = (n: number): string => n.toLocaleString('en-GB');

/** The table row whose first cell starts with the given text, as trimmed cells. */
function row(start: string): string[] {
  const line = LESSON.split('\n').find((l) => l.startsWith(`| ${start}`)) ?? '';
  return line
    .split('|')
    .slice(1, -1)
    .map((cell) => cell.trim());
}

describe('Security testing lesson 2 figures', () => {
  test.each([
    [
      'Notice that AWS wants for a simulated event, such as invented phishing mail',
      'at least 2 weeks',
      'aws-pentest',
    ],
    ['How far ahead the end date of a security.txt file should be', 'less than a year', 'rfc-9116'],
    [
      'Time after which one coordination centre publishes a reported flaw, fixed or not',
      '45 days',
      'certcc-policy',
    ],
    [
      'Time within which CISA’s template promises to confirm that a report has arrived',
      '3 business days',
      'cisa-template',
    ],
  ])('%s', (label, value, source) => {
    expect(LESSON).toMatch(
      new RegExp(
        `label: ${literal(label)}\\n\\s+value: '${literal(value)}'\\n\\s+illustrative: false\\n\\s+sourceId: ${source}\\n`,
      ),
    );
  });

  test.each([
    // NIST SP 800-115, glossary, section 6.5 and appendix B
    'gives the test team authority to conduct defined activities without the need for additional permissions',
    'usually must also consent in writing',
    'criteria for halting the information security testing',
    // CISA’s template
    'Only use exploits to the extent necessary to confirm a vulnerability’s presence',
    // Kubernetes, Twilio, Stripe, Google Cloud
    'will have no effect',
    'connect to real phone numbers',
    'might also affect live mode',
    'you are not required to contact us',
    // RFC 9116, section 5.5, and the CERT guide
    'grants or denies permission for security testing',
    'a process, not an event',
  ])('quotes word for word: %s', (quotation) => {
    expect(LESSON).toContain(`“${quotation}`);
  });

  test('security.txt has its two required fields, and is not presented as a permission', () => {
    expect(LESSON).toMatch(/^Contact: mailto:/m);
    expect(LESSON).toMatch(/^Expires: 2027-06-30T00:00:00Z$/m);
    expect(LESSON).toContain('It is also **no permission**');
  });

  test('NetworkPolicy is not said to know host names or to write a log', () => {
    expect(LESSON).toContain('**It knows no host names.**');
    expect(LESSON).toContain('**It writes no log.**');
    expect(LESSON).toContain('policyTypes: [Egress]');
  });

  test('the scope check refuses by default, and the text counts its tests correctly', () => {
    expect(LESSON).toContain('known.length === 0 || known.length < addresses.length');
    expect(LESSON).toContain('lookup: (_host, _options, done) => done(null, addresses)');
    const table = LESSON.slice(LESSON.indexOf('const refused'), LESSON.indexOf('for (const [name'));
    const cases = table.match(/^\s+\[\s*'/gm) ?? [];
    expect(LESSON).toContain(`the ${String(cases.length)} after it`);
    expect(LESSON).toContain(`would pass those ${String(cases.length)}`);
  });

  test('four workers at 50 requests a second', () => {
    expect(LESSON).toContain(`50 requests a second send ${String(4 * 50)}`);
  });

  test('the sums of the scenario', () => {
    const members = 640;
    const cancelled = 103;
    const requests = 3 * members + cancelled;
    expect(row('The tester’s log')[1]).toContain(`${uk(requests)} requests`);
    expect(LESSON).toContain(`The ${uk(requests)} requests are complete`);
    expect(row('The proxy: from')[1]).toBe(`${String(cancelled * 4)} refused, none allowed`);
    expect(row('The queue of failed')[1]).toBe(`${String(cancelled)} messages, each tried 4 times`);
    // One cancellation every five seconds from 10:07 ends before the stop at 10:16.
    expect(7 * 60 + (cancelled - 1) * 5).toBeLessThanOrEqual(16 * 60);
    expect(LESSON).toContain('For nine minutes, nothing acted on it');
    expect(row('Bookings')).toEqual(['Bookings', uk(5120), uk(5120 + members), uk(5120)]);
    expect(row('Time slots held')[2]).toBe(String(members - cancelled));
    expect(row('Sessions')[2]).toBe(String(members));
    expect(row('Failed messages').slice(2)).toEqual([
      String(cancelled),
      `**${String(cancelled)}**`,
    ]);
    // All cancellations fit into the agreed two hours, and all members are among the 2,000.
    expect((members * 5) / 60).toBeLessThan(120 - 7);
    expect(members).toBeLessThanOrEqual(2000);
  });

  test('the dates of the scenario', () => {
    const weekday = (date: string) =>
      new Date(`${date}T12:00:00Z`).toLocaleDateString('en-GB', {
        weekday: 'long',
        timeZone: 'UTC',
      });
    expect(weekday('2026-10-08')).toBe('Thursday');
    expect(LESSON).toContain('Thursday 8 October 2026');
    expect(weekday('2026-10-01')).toBe('Thursday');
  });

  test('the numbers of the quiz', () => {
    expect(quiz.q2.prompt).toContain(uk(16_200 + 1_800));
    expect(1_740 + 60).toBe(1_800);
    expect(quiz.q2.modelAnswer).toContain('16,200 + 1,800 = 18,000');
    for (const { rubric } of [quiz.q2, quiz.q3])
      expect(rubric.reduce((sum, item) => sum + item.points, 0)).toBe(10);
  });
});
