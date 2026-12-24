import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import quiz from '../quizzes/observability-driven-development';

// Every sourced figure here was checked against its source in December 2026.

const LESSON = readFileSync(
  new URL(
    '../../content/lessons/observability/08-observability-driven-development.mdx',
    import.meta.url,
  ),
  'utf8',
);
const literal = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

describe('Observability lesson 8 figures', () => {
  test.each([
    [
      'Tasks where the best of five agents named every cause, from a realistic user report, 2026',
      '25.3%',
      'orca-bench',
    ],
    ['The best result when the report only said that users have problems', '10.0%', 'orca-bench'],
    [
      'Accuracy lost in that test when the agents could not read the source code',
      '9 to 16 percentage points',
      'orca-bench',
    ],
    [
      'Trials in which false telemetry led an agent to a harmful repair, 2025',
      '90% of 180',
      'aiops-attack',
    ],
    [
      'Time to mitigate at Google, with an AI hypothesis beside the alert',
      '10% lower',
      'google-ai-sre',
    ],
  ])('%s', (label, value, source) => {
    expect(LESSON).toMatch(
      new RegExp(
        `label: ${literal(label)}\\n\\s+value: '${literal(value)}'\\n\\s+illustrative: false\\n\\s+sourceId: ${source}\\n`,
      ),
    );
  });

  test.each([
    ['the older benchmark, and how strict it was', /best model solved 11\.34%/],
    [
      'the common mistakes',
      /In 71\.2%, the agent read a meaning[\s\S]{0,80}In 63\.9%[\s\S]{0,80}In 39\.9%/,
    ],
    ['less context, less accuracy', /accuracy fell by 19 to 50 percentage points/],
    ['queries that fail or are empty', /26 to 40% of the agents’ telemetry queries/],
    ['the defaults of Prometheus', /two minutes or 50 million samples/],
    [
      'the attack was not an ordinary prompt injection',
      /plain orders in the same place did not work/,
    ],
  ])('%s', (_name, wording) => {
    expect(LESSON).toMatch(wording);
  });

  test('claims that are easy to overstate keep their limits', () => {
    expect(LESSON).toMatch(/an answer counted only if it named every plausible cause/);
    expect(LESSON).toMatch(/on a page without a date, and without the details of the test/);
    expect(LESSON).toMatch(/The hour is our rule, not hers/);
    expect(LESSON).toMatch(/removes its raw SQL tools in read-only mode/);
    expect(LESSON.split('\n---\n')[1]).not.toMatch(/root cause/i);
  });

  test('the example uses the current package, and no events on spans', () => {
    expect(LESSON).toContain("from '@opentelemetry/sdk-trace'");
    expect(LESSON).not.toMatch(/sdk-trace-(base|node)|addEvent/);
  });

  test('the size of the raw events is right', () => {
    const events = 12 * 600;
    expect(LESSON).toContain(`are ${events.toLocaleString('en-GB')} events`);
    const bytes = events * 1000;
    expect(LESSON).toContain(`that is ${(bytes / 1e6).toFixed(1)} MB`);
    expect(LESSON).toContain(`about ${(bytes / 4 / 1e6).toFixed(1)} million tokens`);
  });

  test('one case more or less moves a small test set by 7 points', () => {
    expect((9 / 15) * 100).toBe(60);
    expect(Math.round(100 / 15)).toBe(7);
    expect(LESSON).toMatch(/9 of 15, that is 60%, and one lucky case moves it by 7 points/);
  });
});

describe('Observability lesson 8 scenario', () => {
  const perSecond = 12;
  const failing = 0.03;

  test('the groups add up', () => {
    const bookings = perSecond * 600;
    const failed = bookings * failing;
    expect(failed).toBe(216);
    expect(LESSON).toContain(`island ${String(failed)} of ${String(failed)}`);
    expect(LESSON).toContain(`mainland 0 of ${(bookings - failed).toLocaleString('en-GB')}`);
    const perCopy = bookings / 12;
    const share = (n: number): string => ((n / perCopy) * 100).toFixed(1);
    expect(LESSON).toContain(`between ${share(11)}% and ${share(25)}% on each of 12`);
  });

  test('864 bookings fail between 17:30 and 18:10', () => {
    expect(perSecond * failing * 40 * 60).toBeCloseTo(864, 6);
    expect(LESSON).toContain('In 40 minutes, 864 bookings failed');
  });

  test('the suspected release had worked for 20 minutes', () => {
    const served = perSecond * 20 * 60;
    expect(LESSON).toContain(`had served ${served.toLocaleString('en-GB')} bookings`);
    expect(Math.round(served * 0.0002)).toBe(3);
  });

  test('neither deadline could have helped, and the trace is possible', () => {
    const carrier = 2861;
    const pricing = 2893;
    expect(carrier).toBeLessThan(pricing);
    expect(pricing).toBeGreaterThan(500);
    expect(LESSON).toMatch(/GET carrier quote\s+2,861 ms/);
    expect(LESSON).toMatch(/gRPC PriceParcel\s+500 ms\s+DEADLINE_EXCEEDED/);
    // About one slow call at a time, so nothing else in `pricing` gets slower.
    expect(perSecond * failing * (pricing / 1000)).toBeLessThan(1.1);
  });
});

describe('Observability lesson 8 quiz', () => {
  test('waiting for the deadline would show in the p99, and bad copies do not give 21%', () => {
    expect(quiz.q2.prompt).toMatch(/booked without a date\s+0\.3%\s+21%/);
    expect(quiz.q2.prompt).toMatch(/booking\s+p99\s+310 ms\s+300 ms/);
    expect(quiz.q2.modelAnswer).toContain(`${String(100 / 8)}% or ${String(200 / 8)}%`);
  });

  test('the rubrics add up to ten points', () => {
    for (const question of [quiz.q2, quiz.q3]) {
      expect(question.rubric.reduce((sum, item) => sum + item.points, 0)).toBe(10);
    }
  });
});
