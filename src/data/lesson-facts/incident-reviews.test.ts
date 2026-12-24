import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import quiz from '../quizzes/incident-reviews';

// Every sourced figure here was checked against its source in December 2026.

const LESSON = readFileSync(
  new URL('../../content/lessons/observability/09-incident-reviews.mdx', import.meta.url),
  'utf8',
);
const literal = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Minutes after midnight. */
function clock(time: string): number {
  const [hours = 0, minutes = 0] = time.split(':').map(Number);
  return hours * 60 + minutes;
}
const between = (from: string, to: string): number => clock(to) - clock(from);
const hoursAndMinutes = (minutes: number): string =>
  `${String(Math.floor(minutes / 60))} hours and ${String(minutes % 60)} minutes`;

describe('Observability lesson 9 figures', () => {
  test.each([
    [
      'Pairs of decisions that differed only in the result, where the lucky one and the unlucky one got the better mark (1988)',
      '44.3% and 9.3%',
      'outcome-bias',
    ],
    [
      'Outages at Google triggered by a binary push and by a configuration push, 2010 to 2017',
      '37% and 31%',
      'sre-analysis',
    ],
    [
      'Machines taken away, and first pages, in an incident that Google published',
      '16:38 and around 17:10',
      'sre-workbook-postmortem',
    ],
    [
      'Part of a 60-minute review that Etsy’s guide spends on the timeline',
      '35 to 40 minutes',
      'etsy-guide',
    ],
  ])('%s', (label, value, source) => {
    expect(LESSON).toMatch(
      new RegExp(
        `label: ${literal(label)}\\n\\s+value: '${literal(value)}'\\n\\s+illustrative: false\\n\\s+sourceId: ${source}\\n`,
      ),
    );
  });

  test('claims that are easy to get wrong keep their wording', () => {
    // The Institute ranks a checklist as intermediate, and training, warnings and double checks as weaker.
    expect(LESSON).toMatch(/\| Weaker\s+\| Training, a new policy, a warning, a double check/);
    expect(LESSON).toMatch(/\| Intermediate\s+\| A checklist/);
    // Google wants an action from every postmortem, and Etsy does not.
    expect(LESSON).toMatch(/Google calls such a postmortem “ineffective”/);
    expect(LESSON).toMatch(/Etsy says that actions are not a requirement/);
    // Of the eight students who were asked, seven said no and one was unsure.
    expect(LESSON).toMatch(/Of the eight who were asked afterwards, seven said/);
    expect(LESSON).toMatch(/operation that kills 8% of patients/);
    // Three to five actions is our own judgement.
    expect(LESSON).toMatch(/This number is a judgement, and not a finding/);
    expect(LESSON).toContain(`hides those ${String(between('16:38', '17:10'))} minutes`);
  });

  test('the scenario’s times add up', () => {
    const live = between('14:12', '19:49');
    const silent = between('14:12', '19:31');
    const stop = between('19:31', '19:49');
    expect(LESSON).toContain(`live for ${hoursAndMinutes(live)}`);
    expect(LESSON).toContain(`the other ${hoursAndMinutes(silent)}`);
    expect(LESSON).toContain(`People needed ${String(stop)} minutes`);
    expect(LESSON).toContain(`${String(Math.round((silent / live) * 100))}% of the time`);
    expect(LESSON).toContain(`were ${String(between('18:22', '18:36'))} minutes fast`);
    expect(LESSON).toContain('asked the right question within seven minutes');
    expect(between('19:31', '19:38')).toBe(7);
  });

  test('the number of wrong labels follows from the traffic', () => {
    const perMinute = 500;
    const missing = (1240 - 310) / 1240;
    const share = 0.06 * missing; // the region West has 6% of the bookings
    expect(missing).toBe(0.75);
    expect(LESSON).toContain(`gets ${((0.05 + share) * 100).toFixed(1)}%`);
    const wrong = perMinute * share * between('14:12', '19:49');
    expect(Math.round(wrong / 100) * 100).toBe(7600);
    expect(LESSON).toContain('Of about 7,600 wrong labels');
    expect(LESSON).toMatch(/4,200 are corrected\. 3,400 parcels are on the road/);
    expect(4200 + 3400).toBe(7600);
    // The afternoon's bookings are a believable part of a day's 400,000.
    expect(perMinute * between('14:12', '19:49')).toBeLessThan(400_000 / 2);
    expect((80 / 400_000) * 100).toBeCloseTo(0.02);
    expect(LESSON).toContain('that is 0.02%');
  });

  test('the alert would have fired long before the sorting', () => {
    const wrong = 500 * 0.045 * between('14:12', '14:24');
    expect(LESSON).toContain(`some ${String(wrong)} wrong labels`);
    // The 5-minute share passes 1% in the second minute, and then has to stay there for ten.
    expect((0.01 / 0.045) * 5).toBeLessThan(2);
    expect(between('14:24', '18:00')).toBeGreaterThan(3 * 60);
  });

  test('the printed guardrail and its test agree', () => {
    expect(LESSON).toContain('drops 930 of 1240');
    expect(1240 - 310).toBe(930);
    expect(LESSON).toContain(
      'drops 612 of 655 postcodes, and you announced 0. Nothing was changed.',
    );
  });

  test('eleven ideas become four actions', () => {
    const start = LESSON.indexOf('The meeting ends with eleven ideas');
    const table = LESSON.slice(start, LESSON.indexOf('They rejected', start));
    const rows = table.split('\n').filter((line) => line.startsWith('| '));
    expect(rows.length - 2).toBe(4);
    expect(LESSON).toContain('that we left seven');
  });
});

describe('Observability lesson 9 quiz', () => {
  test('question 1: open actions', () => {
    expect(96 - 21).toBe(75);
    expect(quiz.q1.prompt).toContain('the other 75');
    expect(quiz.q1.options.filter((o) => o.correct).map((o) => o.id)).toEqual(['B']);
  });

  test('question 2: the errors fall as old connections reach 30 minutes', () => {
    // Ages are spread evenly, so the share of old connections falls in a straight line.
    const errors = (time: string): number => 18 * (1 - between('10:02', time) / 30);
    expect(errors('10:12')).toBeCloseTo(12);
    expect(errors('10:22')).toBeCloseTo(6);
    expect(errors('10:32')).toBe(0);
    for (const line of ['10:12     metric              checkout errors 12%', '10:22     metric'])
      expect(quiz.q2.prompt).toContain(line);
    expect(80 - 48).toBe(32); // 10:00:48 to 10:01:20
    expect(quiz.q2.modelAnswer).toContain('32 seconds *before*');
  });

  test('both rubrics add up to ten', () => {
    for (const { rubric } of [quiz.q2, quiz.q3])
      expect(rubric.reduce((sum, item) => sum + item.points, 0)).toBe(10);
  });
});
