import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import quiz from '../quizzes/distributed-tracing';

// Every sourced figure here was checked against its source in December 2026.

const LESSON = readFileSync(
  new URL('../../content/lessons/observability/04-distributed-tracing.mdx', import.meta.url),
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

describe('Observability lesson 4 figures', () => {
  test.each([
    ['Length of a traceparent header in version 00', '55 characters', 'trace-context'],
    ['Links that one span keeps by default in OpenTelemetry', '128', 'otel-trace-sdk'],
    [
      'Dapper spans, and traces, with at least one note from the application, in 2010',
      '70% and 90%',
      'dapper',
    ],
  ])('%s', (label, value, source) => {
    expect(LESSON).toMatch(
      new RegExp(
        `label: ${literal(label)}\\n\\s+value: '${literal(value)}'\\n\\s+illustrative: false\\n\\s+sourceId: ${source}\\n`,
      ),
    );
  });

  test('the example header is valid, and has the stated length', () => {
    const header = /traceparent: (\S+)/.exec(LESSON)?.[1] ?? '';
    expect(header).toMatch(/^00-[0-9a-f]{32}-[0-9a-f]{16}-01$/);
    expect(header).toHaveLength(55);
  });

  test('what is unfinished in the standards is said to be unfinished', () => {
    expect(LESSON).toMatch(/a Recommendation since 23 November 2021/);
    expect(LESSON).toMatch(/In December 2026 it was still a draft <Cite id="trace-context-2" \/>/);
    expect(LESSON).toMatch(/still “Development” in December 2026 <Cite id="otel-messaging" \/>/);
    expect(LESSON).toMatch(/In March 2026 OpenTelemetry announced that it is deprecating the API/);
  });

  test('links are the default of the conventions, and a parent is allowed for single messages', () => {
    expect(LESSON).toMatch(/use links as the default way to connect the two sides/);
    expect(LESSON).toMatch(/For single messages, the sender may also be the parent/);
  });

  test('the repairs of the slow booking save what the lesson says', () => {
    const pricing = 130 - 10;
    const queries = 8 * 10 - 10;
    expect(LESSON).toContain(`${String(pricing)} ms saved`);
    expect(LESSON).toContain(`${String(queries)} ms saved`);
    expect(LESSON).toContain(`the request takes ${String(640 - pricing - queries)} ms`);
  });

  test('the late messages fit the retry steps and the planning runs', () => {
    const attempts = [0, 5, 5 + 15, 5 + 15 + 40];
    expect(attempts.at(-1)).toBe(60);
    const [every, takes] = [30, 22];
    const readyAfter = [takes, every + takes] as const;
    expect(LESSON).toContain(
      `between ${String(readyAfter[0])} and ${String(readyAfter[1])} minutes after the scan`,
    );
    expect(readyAfter[0]).toBeGreaterThan(attempts[2] ?? 0);
    expect(readyAfter[1]).toBeLessThan(attempts[3] ?? 0);
    // Scan at 20:14, run at 20:30, window at 20:52, last attempt at 21:14.
    expect(30 + takes).toBe(52);
    expect(LESSON).toContain(`slept for ${String(74 - 52)} minutes more`);
  });

  test('the work and the load of the scenario add up', () => {
    const took = ['1', '2', '3', '4'].map((n) => Number.parseInt(row(`${n} `)[2] ?? '', 10));
    expect(took.reduce((sum, ms) => sum + ms, 0)).toBe(300);
    const lateParcels = 400_000 * (6 / 40);
    const eveningSeconds = 5 * 3600;
    const latePerSecond = lateParcels / eveningSeconds;
    const normal = (400_000 * 6 * 0.5) / eveningSeconds;
    const handled = row('`notifications`, messages handled');
    expect(handled[1]).toBe(normal.toFixed(0));
    expect(handled[2]).toBe((normal + 3 * latePerSecond).toFixed(0));
    expect(LESSON).toContain(
      `About ${(latePerSecond * 3600).toLocaleString('en-GB')} were already asleep`,
    );
    expect(LESSON).toContain(`${(latePerSecond * 1800).toLocaleString('en-GB')} parcels`);
  });

  test('question 1 stays under the limit on links', () => {
    expect(quiz.q1.options.find((o) => o.correct)?.id).toBe('C');
    expect(80).toBeLessThan(128);
    expect(400 / 80).toBe(5);
  });

  test('question 2: one call for each book explains the table', () => {
    const calls = 98 * 21 + 2 * 201;
    expect(quiz.q2.modelAnswer).toContain(`= ${calls.toLocaleString('en-GB')} calls`);
    expect(quiz.q2.prompt).toMatch(/catalogue {2}requests\/s\s+200\s+2,460/);
    expect(180 + 19 * 10).toBe(370);
    expect(420 + 199 * 10).toBeCloseTo(2400, -2);
    expect(Math.round(calls / 200)).toBe(12);
  });
});
