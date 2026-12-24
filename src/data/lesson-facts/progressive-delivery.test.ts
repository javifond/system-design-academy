import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import quiz from '../quizzes/progressive-delivery';

// Every sourced figure here was checked against its source in December 2026.

const LESSON = readFileSync(
  new URL('../../content/lessons/testing-deployment/06-progressive-delivery.mdx', import.meta.url),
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

/** Requests in each group: 16 p (1 − p) ÷ d² (Kohavi and others, 2009, formula 2). */
const perGroup = (p: number, d: number): number => Math.round((16 * p * (1 - p)) / d ** 2);

/** Minutes as the lesson's table words them. */
function duration(minutes: number): string {
  if (minutes < 60) {
    const rounded = Math.max(1, Math.round(minutes));
    return `${String(rounded)} minute${rounded === 1 ? '' : 's'}`;
  }
  const hours = minutes / 60;
  if (hours < 24) return `${hours.toFixed(1)} hours`;
  return `${(hours / 24).toFixed(1)} days`;
}

describe('Testing and deployment lesson 6 figures', () => {
  test.each([
    [
      'What triggered outages at Google, 2010 to 2017',
      '37% binary pushes, 31% configuration pushes',
      'sre-postmortems',
    ],
    [
      'What a typical AWS pipeline waits after the first small step, and after the first region',
      'At least 1 hour, and at least 12 hours',
      'aws-safe-deployments',
    ],
    [
      'Apple’s phased release, by day',
      '1, 2, 5, 10, 20, 50 and 100% of users, over 7 days',
      'apple-phased',
    ],
    [
      'How long CrowdStrike’s faulty update was being delivered on 19 July 2024',
      '78 minutes (04:09 to 05:27 UTC)',
      'crowdstrike-pir',
    ],
  ])('%s', (label, value, source) => {
    expect(LESSON).toMatch(
      new RegExp(
        `label: ${literal(label)}\\n\\s+value: '${literal(value)}'\\n\\s+illustrative: false\\n\\s+sourceId: ${source}\\n`,
      ),
    );
  });

  test('the same figures in the text', () => {
    expect(LESSON).toMatch(/37% were triggered by a binary push and 31% by a configuration push/);
    expect(LESSON).toMatch(/1, 2, 5, 10, 20, 50 and 100% of users with automatic updates/);
    expect(LESSON).toMatch(/pause it, for up to 30 days/);
    expect(LESSON).toMatch(/at least one hour after the first small step, at least 12 hours/);
    expect(LESSON).toMatch(/1%, 5%, 25%, 100%\. That is an example, not a standard/);
    // 5% of the traffic with 20% errors
    expect(0.05 * 0.2).toBeCloseTo(0.01);
    expect(LESSON).toMatch(/5% of the traffic and 20% errors raises .* to only 1%/);
  });

  test('the rule for the number of requests, checked against the paper’s own example', () => {
    // "less than 122,000 users" for a 5% change of a 5% conversion rate
    expect(perGroup(0.05, 0.05 * 0.05)).toBe(121_600);
    expect(perGroup(0.005, 0.005)).toBe(3184);
    expect(LESSON).toContain('**3,184 requests in the canary, and as many in the control**');
    expect(LESSON).toMatch(/95% confidence and 80% power/);
    // ten independent looks, each with a 5% chance of a difference by luck
    expect(Math.round((1 - 0.95 ** 10) * 100)).toBe(40);
    expect(LESSON).toMatch(/at least one differs by luck is about 40%/);
  });

  test('the time that each step needs', () => {
    const needed = perGroup(0.005, 0.005);
    const orders = { peak: 300, night: 15 };
    const requestsPerOrder = 60;
    expect(LESSON).toMatch(/300 orders a minute on a Friday evening, and 15 a minute at night/);
    expect(LESSON).toMatch(/about 60 requests/);
    for (const [label, share] of [
      ['1% ', 0.01],
      ['5% ', 0.05],
      ['25% ', 0.25],
    ] as const) {
      expect(row(label).slice(1)).toEqual(
        [
          orders.peak * requestsPerOrder,
          orders.night * requestsPerOrder,
          orders.peak,
          orders.night,
        ].map((perMinute) => duration(needed / (perMinute * share))),
      );
    }
  });

  test('latency and error budget examples', () => {
    expect(0.05 * 4000 + 0.95 * 200).toBeCloseTo(390);
    expect(LESSON).toMatch(/the average is 390 ms/);

    const month = 30 * 24 * 60;
    const budget = 0.001;
    const spent = 30 / month / budget;
    expect(Math.round(spent * 100)).toBe(69);
    expect((spent * 0.01 * 100).toFixed(1)).toBe('0.7');
    expect(LESSON).toMatch(/spends 69% of the month’s budget\. At 1%, it spends 0\.7%/);
    // every request in a 1% canary fails
    expect(0.01 / budget).toBeCloseTo(10);
    expect(LESSON).toMatch(/at 10 times the normal rate/);
    // catalogue requests in a 30-minute window at 1%: at night, and the orders that the gate needs
    expect(15 * 60 * 0.01 * 30).toBe(270);
    expect(Math.round(3200 / 30 / 0.01 / 60)).toBe(178);
    expect(LESSON).toMatch(/canary gets 270 requests in 30 minutes at 1%/);
    expect(LESSON).toMatch(/about 178 orders a minute/);
    expect(LESSON).toMatch(/fires at 14\.4/);
  });

  test('the Argo Rollouts example keeps its third answer', () => {
    const limit = 0.005 / 2;
    expect(LESSON).toContain(`successCondition: len(result) > 0 && result[0] < ${String(limit)}\n`);
    expect(LESSON).toContain(
      `failureCondition: len(result) > 0 && result[0] >= ${String(limit)}\n`,
    );
    expect(LESSON).toMatch(/\}\[30m\]\)\) >= 3200\n/);
    expect(LESSON.match(/or vector\(0\)\)/g)).toHaveLength(2);
    expect(LESSON).toMatch(/version 1\.11/);
    expect(LESSON).toMatch(/more than four in a row abort the rollout/);

    const hours = [...LESSON.matchAll(/pause: \{ duration: (\d+)([mh]) \}/g)].map(
      ([, n, unit]) => Number(n) / (unit === 'm' ? 60 : 1),
    );
    const total = hours.reduce((sum, h) => sum + h, 0);
    expect(total).toBe(3.5);
    expect(Math.floor(24 / total)).toBe(6);
    expect(LESSON).toMatch(
      /needs 3\.5 hours for each release, so one service can take at most six/,
    );
  });

  test('CrowdStrike’s dates, times and quotations', () => {
    expect(LESSON).toMatch(/\*\*28 February 2024\.\*\* Sensor 7\.11/);
    expect(LESSON).toMatch(/definition has 21 fields\. The code supplies only 20/);
    expect(LESSON).toMatch(/\*\*19 July, 04:09 UTC\.\*\*/);
    expect(LESSON).toMatch(/\*\*05:27 UTC\.\*\* The company reverts the file, 78 minutes later/);
    expect(5 * 60 + 27 - (4 * 60 + 9)).toBe(78);
    expect(LESSON).toContain('“configuration data; it is not code or a kernel driver”');
    expect(LESSON).toContain('“Each Template Instance should be deployed in a staged rollout.”');
    expect(LESSON).toContain('“wider deployment rings”');
    expect(LESSON).toContain('“initially through manual remediation”');
    expect(LESSON).toMatch(/Microsoft estimated 8\.5 million Windows devices/);
  });

  test('the rings are marked as our own reasoning, and their sizes add up', () => {
    const [, rings = ''] = LESSON.split('**The same release with rings**');
    expect(rings).toMatch(/^\s*<Hypothetical \/>/);
    expect(rings).toMatch(/our own reasoning, not the company’s/);
    expect(8_500_000 * 0.001).toBe(8500);
    expect(8_500_000 * 0.01).toBe(85_000);
    expect(rings).toMatch(/0\.1% is 8,500 computers, and 1% is 85,000/);
  });

  test('the quiz answers follow from the numbers in their questions', () => {
    const night = [0.01, 0.05, 0.25].map((share) => 30 * 10 * share);
    expect(night).toEqual([3, 15, 75]);
    expect(quiz.q2.modelAnswer).toMatch(/3 requests\. The next steps had 15 and 75\. That is 93/);
    const failing = 3000 * 0.04;
    expect(failing).toBe(120);
    expect(quiz.q2.modelAnswer).toContain((failing * 36).toLocaleString('en-GB'));
    expect(3000 * 0.01 * 30).toBe(900);
    expect(900 * 0.04).toBe(36);

    const canaryPerMinute = (2000 * 0.4 * 500) / 8000;
    expect(canaryPerMinute).toBe(50);
    expect(perGroup(0.002, 0.002)).toBe(7984);
    expect(Math.round(7984 / canaryPerMinute)).toBe(160);
    expect(perGroup(0.06, 0.012)).toBe(6267);
    expect(Math.round(6267 / canaryPerMinute)).toBe(125);
    expect(quiz.q3.modelAnswer).toMatch(/7,984 payments in each group, about 2 hours and 40 min/);
    expect(quiz.q3.modelAnswer).toMatch(/6,267 payments in each group, about 2 hours and 5 min/);
  });
});
