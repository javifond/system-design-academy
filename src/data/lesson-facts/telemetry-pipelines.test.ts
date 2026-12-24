import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import quiz from '../quizzes/telemetry-pipelines';

// Every sourced figure here was checked against its source in December 2026.

const LESSON = readFileSync(
  new URL('../../content/lessons/observability/05-telemetry-pipelines.mdx', import.meta.url),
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

describe('Observability lesson 5 figures', () => {
  test.each([
    [
      'Finished spans that OpenTelemetry’s batching processor holds in a service before it drops more',
      '2,048 by default',
      'otel-sdk',
    ],
    [
      'Traces that the tail sampling processor holds, and how long it waits',
      '50,000 traces and 30 s by default',
      'tail-sampling',
    ],
    [
      'Time after which an exporter in the Collector stops retrying',
      '300 s by default',
      'exporter-helper',
    ],
    ['How long Prometheus keeps samples if you set nothing', '15 days', 'prometheus-storage'],
  ])('%s', (label, value, source) => {
    expect(LESSON).toMatch(
      new RegExp(
        `label: ${literal(label)}\\n\\s+value: '${literal(value)}'\\n\\s+illustrative: false\\n\\s+sourceId: ${source}\\n`,
      ),
    );
  });

  test('the batch processor is presented as deprecated, and is not in the configuration', () => {
    expect(LESSON).toMatch(
      /deprecated since November 2026\*\*, and its removal is planned for May 2027/,
    );
    expect(LESSON).not.toMatch(/^ {2}batch:/m);
    expect(LESSON).not.toMatch(/processors: \[[^\]]*\bbatch\b/);
  });

  test('metrics are made in front of the sampler, and the memory limiter comes first', () => {
    expect(LESSON).toContain('processors: [memory_limiter, filter/health, redaction]');
    expect(LESSON).toContain('exporters: [span_metrics, forward]');
    expect(LESSON).toMatch(/receivers: \[forward\]\n\s+processors: \[tail_sampling\]/);
  });

  test('audit logs are never sampled, and a hash is not called anonymous', () => {
    expect(LESSON).toMatch(/audit log\.\*\* Its entries are never sampled/);
    expect(LESSON).toContain('**A hash is not anonymous.**');
  });

  test.each([20, 100, 300, 1000])('a 1%% sample of %i failures', (failures) => {
    const cells = row(`${failures.toLocaleString('en-GB')} `);
    const none = 0.99 ** failures * 100;
    expect(cells[1]).toBe(String(failures * 0.01));
    expect(cells[2]).toBe(`${none < 1 ? none.toFixed(3) : none.toFixed(0)}%`);
  });

  test('about 300 failures are needed for 95% certainty', () => {
    expect(Math.ceil(Math.log(0.05) / Math.log(0.99))).toBe(299);
    expect(LESSON).toContain('you need about 300 failures of one kind to be 95% sure');
  });

  test('the memory of the tail sampler, and the queue', () => {
    const waiting = 2000 * 30;
    expect(LESSON).toContain(`2,000 × 30 = **${waiting.toLocaleString('en-GB')}**`);
    expect(waiting).toBeGreaterThan(50_000);
    expect(LESSON).toContain(`pushed out after ${String(50_000 / 2000)} seconds`);
    expect(LESSON).toContain(`= **${String((waiting * 20 * 1000) / 1e9)} GB**`);
    expect(LESSON).toContain(
      `500,000 spans at 2,000 a second is ${String(500_000 / 2000)} seconds`,
    );
    expect(1 / 0.1 ** 4).toBeCloseTo(10_000);
  });

  test('the weighted and the unweighted summary', () => {
    const rows = [
      { n: 1000, ms: 3000, failed: 1, weight: 1 },
      { n: 990, ms: 100, failed: 0, weight: 100 },
    ];
    const summary = (weighted: boolean) => {
      const add = (value: (r: (typeof rows)[number]) => number) =>
        rows.reduce((sum, r) => sum + r.n * (weighted ? r.weight : 1) * value(r), 0);
      const requests = add(() => 1);
      const averageMs = Math.round(add((r) => r.ms) / requests);
      return `{ requests: ${String(requests)}, failed: ${String(add((r) => r.failed) / requests)}, averageMs: ${String(averageMs)} }`;
    };
    expect(LESSON).toContain(summary(false));
    expect(LESSON).toContain(summary(true));
  });

  test('an empty search in the scenario was as likely as heads', () => {
    expect((0.99 ** 71 * 100).toFixed(0)).toBe('49');
    expect(LESSON).toContain('which is 49%');
    // Tuesday 14:05 to Thursday 09:20, and the share that fell on Tuesday
    const hours = 24 - (14 + 5 / 60) + 24 + 9 + 20 / 60;
    expect(Math.floor(hours)).toBe(43);
    const onTuesday = (71 / hours) * (24 - (14 + 11 / 60));
    expect(Math.round(onTuesday)).toBe(16);
  });

  test('the bill in the scenario adds up', () => {
    const gb = (traces: number, spans: number) => (traces * spans * 1000) / 1e9;
    const pages = gb(2_000_000, 5);
    const scans = gb(2_400_000, 4);
    const bookings = gb(400_000, 12);
    const health = gb(((100 * 2) / 10) * DAY, 1);
    expect(row('Tracking pages')[3]).toBe(`${pages.toFixed(1)} GB`);
    expect(row('Scans')[3]).toBe(`${scans.toFixed(1)} GB`);
    expect(row('Bookings')[3]).toBe(`${bookings.toFixed(1)} GB`);
    expect(row('Health checks')[3]).toBe(`${health.toFixed(1)} GB`);
    const total = pages + scans + bookings + health;
    expect(LESSON).toContain(
      `Bookings are ${((bookings / total) * 100).toFixed(0)}% of the volume`,
    );
    const kept = bookings + 0.02 * (pages + scans);
    expect(LESSON).toContain(`That is ${kept.toFixed(1)} GB a day`);
    expect(((1 - kept / total) * 100).toFixed(0)).toBe('80');
  });

  test('the numbers of the quiz', () => {
    expect(0.2 + 1 + 0.05 * 98.8).toBeCloseTo(6.1, 1);
    expect(1.2 / 0.2).toBeCloseTo(6);
    expect(80 - 20).toBe(60);
    const q3 = quiz.q3.modelAnswer;
    const perDay = 2000 * DAY;
    expect((perDay * 2500) / 1e9).toBe(432);
    expect(432 + 300 + 210 + 38 + 12 + 8).toBe(1000);
    const list = Math.round((perDay * 1700) / 1e9);
    expect(q3).toContain(`about ${String(list)} GB`);
    const afterDrops = 1000 - 210 - 38 - list;
    expect(q3).toContain(`**${String(afterDrops)} GB**`);
    const traces = Math.round(300 * (0.01 + 0.25 * 0.99));
    expect(q3).toContain(`so ${String(traces)} GB`);
    expect(q3).toContain(`Total: ${String(afterDrops - 300 + traces)} GB`);
  });
});
