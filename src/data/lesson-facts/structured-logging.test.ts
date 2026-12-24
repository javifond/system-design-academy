import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import quiz from '../quizzes/structured-logging';

// Every sourced figure here was checked against its source in December 2026.

const LESSON = readFileSync(
  new URL('../../content/lessons/observability/02-structured-logging.mdx', import.meta.url),
  'utf8',
);
const literal = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const thousands = (n: number): string => Math.round(n).toLocaleString('en-GB');

/** The table row whose first cell starts with the given text, as trimmed cells. */
function row(start: string): string[] {
  const line = LESSON.split('\n').find((l) => l.startsWith(`| ${start}`)) ?? '';
  return line
    .split('|')
    .slice(1, -1)
    .map((cell) => cell.trim());
}

const DAY = 86_400;

describe('Observability lesson 2 figures', () => {
  test.each([
    ['Severity in RFC 5424 (syslog)', '8 levels, and 0 is the worst', 'rfc5424'],
    ['Severity in OpenTelemetry', '1 to 24, and 17 or higher is an error', 'otel-data-model'],
    [
      'Log files that Kubernetes keeps for each container by default',
      '5 files of 10 MiB',
      'k8s-logging',
    ],
    ['Default limit of fields in one Elasticsearch index', '1,000', 'elastic-limits'],
  ])('%s', (label, value, source) => {
    expect(LESSON).toMatch(
      new RegExp(
        `label: ${literal(label)}\\n\\s+value: '${literal(value)}'\\n\\s+illustrative: false\\n\\s+sourceId: ${source}\\n`,
      ),
    );
  });

  test('the current OpenTelemetry names are used, and the old ones are called deprecated', () => {
    expect(LESSON).toMatch(
      /`http\.request\.method`, `http\.response\.status_code` and `http\.route` are stable/,
    );
    expect(LESSON).toMatch(/older `http\.method` and `http\.status_code` are deprecated/);
    expect(LESSON).toMatch(/top-level fields `trace_id`, `span_id` and `trace_flags`/);
  });

  test('high cardinality is a problem of labels, not of log fields', () => {
    expect(LESSON).toMatch(/high cardinality is fine in a log field/);
    expect(LESSON).toMatch(/As a _metric label_, 400,000 parcels a day become 400,000 new/);
  });

  test('a pseudonym is still presented as personal data', () => {
    expect(LESSON).toMatch(/The law still treats the result as personal data if somebody can/);
  });

  test('the daily volume follows from its sum', () => {
    const gb = (bytes: number) => (1000 * DAY * bytes) / 1e9;
    for (const [start, bytes] of [
      ['Ten lines of 300 bytes', 10 * 300],
      ['One event of 1 KB', 1000],
      ['`DEBUG` left on: 100 lines', 100 * 300],
    ] as const) {
      const cells = row(start);
      expect(cells[1]).toBe(`${thousands(bytes / 1000)} KB`);
      expect(cells[2]).toBe(`${thousands(gb(bytes))} GB`);
      expect(cells[3]).toBe(`${((gb(bytes) * 30) / 1000).toFixed(1)} TB`);
    }
  });

  test('the costs inside the process follow from the measurements', () => {
    expect(100 * 1.6).toBe(160); // ms of work in each second
    expect(LESSON).toContain('that is 16% of one processor core');
    const secondsOnNode = (5 * 10 * 1024 * 1024) / (100 * 3000);
    expect(secondsOnNode).toBeLessThan(180);
    expect(LESSON).toContain('hold less than three minutes');
    expect(1e9 / 3.6e6 / 60).toBeLessThan(5);
    expect(LESSON).toContain('That is under five minutes for all of them');
  });

  test('the scenario adds up', () => {
    const work = 2_000_000 + 400_000 * 6 + 400_000;
    expect(work).toBe(4_800_000);
    const lines = work * 10;
    expect(LESSON).toContain(`${thousands(lines / 1e6)} million lines a day`);
    expect(Math.round(lines / 1440 / 1000)).toBe(33);

    // First warning on Tuesday at 09:34, the old version back on Wednesday at 16:50.
    const seconds = (Date.UTC(2026, 11, 2, 16, 50) - Date.UTC(2026, 11, 1, 9, 34)) / 1000;
    const between = seconds / 312;
    expect(between / 60).toBeCloseTo(6, 1);
    expect(Math.round(between / 2 / 10) * 10).toBe(180);
    expect(LESSON).toContain('about 1 case in 180');
    expect(new Date(Date.UTC(2026, 11, 2)).getUTCDay()).toBe(3);

    expect((lines * 250) / 1e9).toBe(12);
    expect(((work * 1200) / 1e9).toFixed(1)).toBe('5.8');
  });
});

describe('Observability lesson 2 quiz figures', () => {
  test('question 2: three lines for each failure', () => {
    const failed = 540 / 3;
    expect(quiz.q2.modelAnswer).toContain(`**${thousands(failed)} failed purchases a minute`);
    expect(failed / 3000).toBe(0.06);
    expect(27 / 3 / 3000).toBe(0.003);
    expect(540 / 3000).toBe(0.18);
    expect(0.06 / (5 / 20)).toBeCloseTo(0.24);
    expect(0.06 / 0.1).toBeCloseTo(0.6);
  });

  test('question 3: the volume of a night', () => {
    expect((30_000 * 2 * 1000) / 1e6).toBe(60);
    expect(quiz.q3.modelAnswer).toContain('60 MB a night');
  });
});
