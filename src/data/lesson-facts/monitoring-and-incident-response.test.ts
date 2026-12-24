import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import quiz from '../quizzes/monitoring-and-incident-response';

// Every sourced figure here was checked against its source in December 2026.

const LESSON = readFileSync(
  new URL(
    '../../content/lessons/application-security/09-monitoring-and-incident-response.mdx',
    import.meta.url,
  ),
  'utf8',
);
const literal = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Alarms per day of a detector, given its two rates. */
function alarms(events: number, thieves: number, caught: number, wronglyFlagged: number) {
  const real = thieves * caught;
  const wrong = (events - thieves) * wronglyFlagged;
  return { real, wrong, share: real / (real + wrong) };
}

/** Minutes since midnight of a time such as 09:41. */
function minutes(time: string): number {
  const [h = 0, m = 0] = time.split(':').map(Number);
  return h * 60 + m;
}

describe('Security lesson 9 figures', () => {
  test.each([
    [
      'Limit for telling the authority about a personal data breach, under the GDPR',
      '72 hours after becoming aware of it, where feasible',
    ],
    [
      'Credentials that Cloudflare failed to rotate after the 2023 Okta breach',
      'One token and three service accounts, out of thousands',
    ],
    [
      'Time that Okta investigated in 2023 before it saw the suspicious downloads in its logs',
      '14 days',
    ],
    ['How often AWS CloudTrail delivers a signed digest of its log files', 'Every hour'],
    [
      'Real attacks among the alarms of a “99% accurate” detector, in this lesson’s sum',
      'About 1 in 100',
    ],
  ])('%s', (label, value) => {
    expect(LESSON).toMatch(new RegExp(`label: ${literal(label)}\\n\\s+value: '${literal(value)}'`));
  });

  test('NIST’s current guide is Revision 3 of April 2025, and Revision 2 is called replaced', () => {
    expect(LESSON).toContain('Revision 2 of NIST’s guide, from 2012');
    expect(LESSON).toContain('**Revision 3 replaced it in April 2025**');
  });

  test('the GDPR is quoted from Articles 33 and 34', () => {
    expect(LESSON).toContain(
      '“without undue delay and, where feasible, not later than 72 hours after having become aware of it”',
    );
    expect(LESSON).toContain(
      '“unlikely to result in a risk to the rights and freedoms of natural persons”',
    );
    // 96 hours was under negotiation, not law. When it is adopted, change the lesson, card and quiz.
    expect(LESSON).toContain(
      'agreed their position for talks with the European Parliament: 96 hours',
    );
    expect(LESSON).toContain('Until a change is adopted and applies, 72 hours stands.');
  });

  test('Cloudflare and Okta figures match their own reports', () => {
    expect(LESSON).toContain('rotated more than 5,000');
    expect(LESSON).toContain('investigated for 14 days without seeing the downloads');
    // From 18 October to 14 November 2023.
    const days = (Date.UTC(2023, 10, 14) - Date.UTC(2023, 9, 18)) / 86_400_000;
    expect(days).toBe(27);
    expect(LESSON).toContain('nearly four weeks passed');
  });
});

describe('Security lesson 9 sums', () => {
  test('the detector table', () => {
    const rows = [
      { row: 'Catches 99%, wrongly flags 1%', caught: 0.99, flagged: 0.01 },
      { row: 'Catches **100%**, wrongly flags 1%', caught: 1, flagged: 0.01 },
      { row: 'Catches 70%, wrongly flags 0.01%', caught: 0.7, flagged: 0.0001 },
    ];
    for (const { row, caught, flagged } of rows) {
      const { wrong, share } = alarms(50_000, 5, caught, flagged);
      const cells = [row, String(Math.round(wrong)), `${String(Math.round(share * 100))}%`];
      expect(LESSON).toMatch(new RegExp(cells.map(literal).join(' *\\| *')));
    }
  });

  test('505 alarms of ten minutes are 84 hours', () => {
    const { real, wrong } = alarms(50_000, 5, 0.99, 0.01);
    expect(Math.round(real + wrong)).toBe(505);
    expect(Math.round((505 * 10) / 60)).toBe(84);
    expect(LESSON).toContain('505 alarms are 84 hours');
  });

  test('the quiz detector: 200 false flags a day, about 1 in 200 real, 33 hours', () => {
    const { wrong, share } = alarms(40_000, 1, 0.95, 0.005);
    expect(Math.round(wrong)).toBe(200);
    expect(1 / share).toBeGreaterThan(190);
    expect(1 / share).toBeLessThan(220);
    expect(Math.round((200 * 10) / 60)).toBe(33);
    expect(quiz.q3.modelAnswer).toContain('33 hours');
  });

  test('the timeline adds up', () => {
    const row = (time: string): string =>
      new RegExp(`^\\| ${time} .*$`, 'm').exec(LESSON)?.[0] ?? '';
    expect(row('09:41')).toContain(`${String(minutes('09:41') - minutes('09:12'))} minutes`);
    expect(row('10:34')).toContain(`${String(minutes('10:34') - minutes('09:41'))} minutes`);
    expect(row('09:41')).toContain('24 accounts');
    expect(row('10:21')).toContain('61 accounts');
    expect(LESSON).toContain(`${String(61 - 24)} more companies were opened`);
  });
});
