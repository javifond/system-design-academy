import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';

// Every sourced figure here was checked against its source in December 2026.

const LESSON = readFileSync(
  new URL('../../content/lessons/observability/01-observability-signals.mdx', import.meta.url),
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

const DAY = 86_400;

describe('Observability lesson 1 figures', () => {
  test.each([
    ['Average size of one stored sample in Prometheus', '1 to 2 bytes', 'prometheus-storage'],
    ['Average size of one span in Google’s Dapper, in 2010', '426 bytes', 'dapper'],
    [
      'Added latency when Dapper recorded every web search, and 1 in 16',
      '16.3%, and 2.12% (within the error of 2.5%)',
      'dapper',
    ],
    [
      'Overhead of Google’s continuous profiling over all machines, in 2010',
      'Less than 0.01%',
      'gwp',
    ],
  ])('%s', (label, value, source) => {
    expect(LESSON).toMatch(
      new RegExp(
        `label: ${literal(label)}\\n\\s+value: '${literal(value)}'\\n\\s+illustrative: false\\n\\s+sourceId: ${source}\\n`,
      ),
    );
  });

  test('profiles are not presented as a finished OpenTelemetry signal', () => {
    expect(LESSON).toMatch(/In December 2026, profiles were still listed as under development/);
    expect(LESSON).toMatch(/a public alpha, and the project advises against using it for critical/);
  });

  test('the average of the eight requests is right', () => {
    const times = [90, 110, 95, 7900, 105, 7800, 100, 100];
    const mean = times.reduce((sum, t) => sum + t, 0) / times.length;
    expect(LESSON).toContain(`the average, ${Math.round(mean).toLocaleString('en-GB')} ms`);
  });

  test('the daily cost of each signal follows from its sum', () => {
    const samples = (10_000 * DAY) / 15;
    expect(samples).toBe(57_600_000);
    expect(row('Metrics: 10,000 series')[2]).toBe(`${((samples * 2) / 1e9).toFixed(2)} GB`);
    expect(row('Events: one for each')[2]).toBe(`${((1000 * DAY * 1000) / 1e9).toFixed(0)} GB`);
    const traces = 1000 * 20 * DAY * 426;
    expect(row('Traces: every request')[2]).toBe(`${(traces / 1e9).toFixed(0)} GB`);
    expect(row('Traces: 1 request in 1,024')[2]).toBe(`${(traces / 1024 / 1e9).toFixed(1)} GB`);
  });

  test('the scenario stays below the p99, and its load is small enough to miss', () => {
    const pages = 2_000_000;
    const share = 0.004;
    expect(share).toBeLessThan(0.01);
    expect(LESSON).toContain(
      `which is ${(pages * share).toLocaleString('en-GB')} slow pages a day`,
    );
    const slowPerSecond = (pages * share) / DAY;
    expect(LESSON).toContain(`One slow page every ${(1 / slowPerSecond).toFixed(0)} seconds`);
    // 7.6 s on the clock, on a core that is 31% busy with other requests.
    const work = 7.6 * (1 - 0.31);
    expect(LESSON).toContain(`about ${work.toFixed(1)} seconds of work`);
    const extraLoad = ((slowPerSecond * work) / 20) * 100;
    expect(LESSON).toContain(`from 31% to ${(31 + extraLoad).toFixed(1)}%`);
    expect((extraLoad / (31 + extraLoad)) * 100).toBeCloseTo(7, 0);
    expect(LESSON).toContain(`${(14_000 * 40).toLocaleString('en-GB')} parses`);
  });

  test('the slow trace adds up', () => {
    const inner = 12 + 7640 + 21;
    expect(inner).toBeLessThan(7730);
    expect(LESSON).toMatch(/GetShopSettings\s+7,640 ms/);
    expect(LESSON).toMatch(/SELECT shop, return_points\s+38 ms/);
  });
});
