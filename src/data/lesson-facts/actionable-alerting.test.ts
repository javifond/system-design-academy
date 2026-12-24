import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import quiz from '../quizzes/actionable-alerting';

// Every sourced figure here was checked against its source in December 2026.

const LESSON = readFileSync(
  new URL('../../content/lessons/observability/06-actionable-alerting.mdx', import.meta.url),
  'utf8',
);
const literal = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Every table row whose first cell is exactly the given text, as trimmed cells. */
const rows = (first: string): string[][] =>
  LESSON.split('\n')
    .filter((line) => line.startsWith('|'))
    .map((line) =>
      line
        .split('|')
        .slice(1, -1)
        .map((cell) => cell.trim()),
    )
    .filter((cells) => cells[0] === first);

const PERIOD_HOURS = 30 * 24;
const BUDGET = 0.001;
const hoursToAlert = (failing: number, window: number, limit: number): number =>
  (BUDGET / failing) * window * limit;
const percentGone = (hours: number, burn: number): number => (burn * hours * 100) / PERIOD_HOURS;

describe('Observability lesson 6 figures', () => {
  test.each([
    [
      'Page for a 99.9% objective, over 1 hour and 5 minutes',
      'Burn rate 14.4, with 2% of the 30-day budget gone',
      'workbook-alerting',
    ],
    [
      'Page for a 99.9% objective, over 6 hours and 30 minutes',
      'Burn rate 6, with 5% of the budget gone',
      'workbook-alerting',
    ],
    [
      'Ticket for a 99.9% objective, over 3 days and 6 hours',
      'Burn rate 1, with 10% of the budget gone',
      'workbook-alerting',
    ],
    [
      'Most incidents that Google’s SRE teams accept in a 12-hour shift',
      '2, because each takes 6 hours on average with its follow-up',
      'sre-oncall',
    ],
  ])('%s', (label, value, source) => {
    expect(LESSON).toMatch(
      new RegExp(
        `label: ${literal(label)}\\n\\s+value: '${literal(value)}'\\n\\s+illustrative: false\\n\\s+sourceId: ${source}\\n`,
      ),
    );
  });

  test('the recommended windows follow the workbook, and their budgets add up', () => {
    expect(rows('Page')).toEqual([
      ['Page', '1 hour', '5 minutes', '14.4', '2%'],
      ['Page', '6 hours', '30 minutes', '6', '5%'],
    ]);
    expect(rows('Ticket')).toEqual([['Ticket', '3 days', '6 hours', '1', '10%']]);
    expect(percentGone(1, 14.4)).toBeCloseTo(2);
    expect(percentGone(6, 6)).toBeCloseTo(5);
    expect(percentGone(72, 1)).toBeCloseTo(10);
  });

  test('the time to an alert follows from the formula', () => {
    expect(Math.round(hoursToAlert(1, 1, 14.4) * 3600)).toBe(52);
    expect(rows('100%')[0]).toEqual(['100%', '1,000', 'Page, from the 1 h rule', '52 s', '2%']);
    expect(hoursToAlert(0.1, 1, 14.4) * 3600).toBeCloseTo(8 * 60 + 38.4);
    expect(rows('10%')[0]?.[3]).toBe('8 min 38 s');
    expect(Math.round(hoursToAlert(0.02, 1, 14.4) * 60)).toBe(43);
    expect(rows('2%')[0]?.[3]).toBe('43 min');
    expect(Math.round(hoursToAlert(0.01, 1, 14.4) * 60)).toBe(86);
    expect(LESSON).toContain('86 minutes, so the hour never gets there');
    expect(hoursToAlert(0.01, 6, 6)).toBeCloseTo(3.6);
    expect(rows('1%')[0]).toEqual(['1%', '10', 'Page, from the 6 h rule', '3 h 36 min', '5%']);
    expect(hoursToAlert(0.002, 72, 1)).toBeCloseTo(36);
    expect(rows('0.2%')[0]?.[3]).toBe('36 h');
  });

  test('simple limits are described with the workbook’s figures', () => {
    expect((10 / (PERIOD_HOURS * 60)) * 100).toBeCloseTo(0.02, 2);
    expect(LESSON).toContain('ten such minutes use only 0.02% of the monthly budget');
    expect((24 * 60) / 10).toBe(144);
    expect(LESSON).toContain('144 alerts a day');
    expect(Math.round(percentGone(1, 1000))).toBe(139);
    expect(LESSON).toContain('140% of the budget is gone');
  });

  test('a total outage uses about 15% before a person can act', () => {
    const minutesOfBudget = PERIOD_HOURS * 60 * BUDGET;
    expect((100 / minutesOfBudget).toFixed(1)).toBe('2.3');
    expect(Math.round(((52 / 60 + 0.5 + 5) / minutesOfBudget) * 100)).toBe(15);
    expect(LESSON).toMatch(/about 15% is gone before anybody has touched anything/);
  });

  test('the page after a big outage ends with the 30-minute window', () => {
    expect(((10 / 360) * 100).toFixed(1)).toBe('2.8');
    expect(6 * BUDGET * 100).toBeCloseTo(0.6);
    expect(LESSON).toMatch(/ten bad minutes in 360 are 2\.8%, and its limit is 0\.6%/);
  });

  test('one failure in ten is a burn rate of 100, not the 1,000 that the workbook prints', () => {
    expect(0.1 / BUDGET).toBeCloseTo(100);
    expect((100 / (10 * PERIOD_HOURS * BUDGET)).toFixed(1)).toBe('13.9');
    expect(LESSON).toMatch(/a burn rate of 100, and the phone rings/);
    expect(LESSON).toContain('13.9% of the monthly budget');
  });

  test('the printed rule has both windows of each pair', () => {
    const pairs: [string, string][] = [
      ['1h', '14.4'],
      ['5m', '14.4'],
      ['6h', '6'],
      ['30m', '6'],
      ['3d', '1'],
      ['6h', '1'],
    ];
    for (const [window, limit] of pairs) {
      expect(LESSON).toContain(
        `service:request_errors:ratio_rate${window}{service="booking"} > ${limit} * 0.001`,
      );
      expect(LESSON).toContain(`record: service:request_errors:ratio_rate${window}`);
    }
    expect(LESSON).toContain('absent(http_requests_total{service="booking"})');
  });

  test('the limits for a shift and for a rota are those of the SRE book', () => {
    expect(LESSON).toContain('At most two incidents in a 12-hour shift');
    expect(LESSON).toMatch(/eight people as the minimum for one place/);
    expect(LESSON).toMatch(/or six in each of two places/);
  });
});

describe('Observability lesson 6 scenario', () => {
  const RELEASE = 20 * 3600 + 30 * 60;
  const clock = (seconds: number): string => {
    const minutes = Math.floor((RELEASE + seconds) / 60);
    return `${String(Math.floor(minutes / 60))}:${String(minutes % 60).padStart(2, '0')}`;
  };

  const at = (series: number[], index: number): number => series[index] ?? 0;

  /** Ten workers empty the queue. 300 ms for each scan until the rollback, 50 ms after it. */
  function evening(rollback: number) {
    const arrived = [0];
    const late = [0];
    const stored = [0];
    let served = 0;
    let next = 0;
    let lastLate = 0;
    let page = 0;
    for (let t = 0; t < 14_400; t++) {
      arrived.push(at(arrived, t) + (t < 9_000 ? 80 : 14));
      const now = Math.min(10 / (t < rollback ? 0.3 : 0.05), at(arrived, t + 1) - served);
      served += now;
      while (at(arrived, next + 1) < served) next++;
      const isLate = t - next > 120;
      if (isLate) lastLate = t;
      late.push(at(late, t) + (isLate ? now : 0));
      stored.push(served);
      const from = Math.max(0, t + 1 - 3600);
      const before = Math.max(0, 3600 - t - 1) * 80;
      const share = (at(late, t + 1) - at(late, from)) / (served - at(stored, from) + before);
      if (page === 0 && share > 14.4 * 0.01) page = t;
    }
    return { arrived, stored, late: at(late, late.length - 1), lastLate, page };
  }

  test('the 70 alerts add up', () => {
    const table = LESSON.slice(
      LESSON.indexOf('| Alert '),
      LESSON.indexOf('The queue alert was right'),
    );
    const counts = [...table.matchAll(/\| (\d+) +\|/g)].map((m) => Number(m[1]));
    expect(counts).toEqual([32, 14, 9, 5, 5, 5]);
    expect(counts.reduce((sum, n) => sum + n, 0)).toBe(70);
    expect((22 * 60 + 50 - (20 * 60 + 30)) / 70).toBe(2);
  });

  test('the queue grows as the story says', () => {
    const { arrived, stored, late, lastLate, page } = evening(9_300);
    const atCall = 8_400;
    const waiting = at(arrived, atCall) - at(stored, atCall);
    expect(Math.round(waiting / 1000)).toBe(392);
    expect(LESSON).toContain('392,000 scans are waiting');
    const behind = atCall - at(stored, atCall) / 80;
    expect(new Date(Math.round(behind) * 1000).toISOString().slice(11, 19)).toBe('01:21:40');
    expect(LESSON).toContain('-- 01:21:40');
    expect(clock(at(stored, atCall) / 80)).toBe('21:28');
    expect(clock(arrived.findIndex((n, t) => n - at(stored, t) > 10_000))).toBe('20:33');
    expect(clock(page)).toBe('20:50');
    expect(clock(lastLate + 60)).toBe('23:42');
    expect(Math.round(late / 10_000)).toBe(75);
    expect(late).toBeLessThan(750_000);
    expect(LESSON).toContain('Almost 750,000 scans were late');
    expect(2_400_000 * 30 * 0.01).toBe(720_000);
    expect(Math.round((late / 720_000) * 100)).toBe(104);
  });

  test('an earlier rollback costs less than a third of the budget', () => {
    const { late } = evening(2_100);
    expect(Math.round(late / 10_000)).toBe(21);
    expect(Math.round((late / 720_000) * 100)).toBe(29);
    expect(LESSON).toMatch(/29% of the month’s budget and not 104%/);
  });

  test('the slow estimates push the processors of `routing` over the 70% limit', () => {
    const extraCores = (10 / 0.3) * 0.25;
    expect(0.25 + extraCores / 16).toBeGreaterThan(0.7);
    expect(0.25 + extraCores / 16).toBeLessThan(0.9);
    expect(262 + 18).toBeLessThan(300);
  });
});

describe('Observability lesson 6 quiz', () => {
  test('question 1: only the two pairs and a ticket catch both problems', () => {
    expect(quiz.q1.options.filter((o) => o.correct).map((o) => o.id)).toEqual(['D']);
    expect(percentGone(10 / 60, 10).toFixed(2)).toBe('0.23');
    expect(Math.round(percentGone(20 / 60, 1000))).toBe(46);
    expect(0.005 / BUDGET).toBeCloseTo(5);
    expect(hoursToAlert(0.005, 72, 1)).toBeCloseTo(14.4);
    expect(percentGone(48, 5)).toBeCloseTo(100 / 3);
  });

  test('question 3: one refund is a burn rate of 83, and 06:30 leaves 40 minutes', () => {
    expect(12 * PERIOD_HOURS).toBe(8_640);
    expect(Math.floor(8_640 * BUDGET)).toBe(8);
    expect(Math.round(1 / 12 / BUDGET)).toBe(83);
    expect(8 * 60 - (6 * 60 + 30) - 50).toBe(40);
    expect(Math.exp(-36)).toBeLessThan(1e-9);
  });

  test('each open question is worth 10 points', () => {
    for (const q of [quiz.q2, quiz.q3])
      expect(q.rubric.reduce((sum, item) => sum + item.points, 0)).toBe(10);
  });
});
