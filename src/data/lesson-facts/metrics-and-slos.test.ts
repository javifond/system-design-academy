import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import quiz from '../quizzes/metrics-and-slos';

// Every sourced figure here was checked against its source in December 2026.

const LESSON = readFileSync(
  new URL('../../content/lessons/observability/03-metrics-and-slos.mdx', import.meta.url),
  'utf8',
);
const literal = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const gb = (n: number): string => n.toLocaleString('en-GB');

/** The table row whose first cell starts with the given text, as trimmed cells. */
function row(start: string): string[] {
  const line = LESSON.split('\n').find((l) => l.startsWith(`| ${start}`)) ?? '';
  return line
    .split('|')
    .slice(1, -1)
    .map((cell) => cell.trim());
}

/** Buckets as [upper boundary, cumulative count]; the last one is +Inf. */
type Buckets = [number, number][];

/** What histogram_quantile() does with a classic histogram: a straight line inside one bucket. */
function estimate(phi: number, buckets: Buckets): number {
  const rank = phi * (buckets.at(-1)?.[1] ?? 0);
  let low = 0;
  let below = 0;
  for (const [high, count] of buckets) {
    if (count >= rank) {
      return high === Infinity ? low : low + ((high - low) * (rank - below)) / (count - below);
    }
    low = high;
    below = count;
  }
  return NaN;
}

/** The exact percentile of a list: the value at that rank. */
function exact(phi: number, values: number[]): number {
  return values.toSorted((a, b) => a - b)[Math.ceil(phi * values.length) - 1] ?? NaN;
}

describe('Observability lesson 3 figures', () => {
  test.each([
    [
      'Label combinations for each metric, in the guideline of Prometheus',
      'Below 10. Above 100, look for another way',
      'prom-instrumentation',
    ],
    [
      'Range that Grafana chooses for a rate',
      'At least 4 times the scrape interval',
      'grafana-rate',
    ],
    [
      'Label combinations for each metric before OpenTelemetry’s default limit',
      '2,000',
      'otel-metrics-sdk',
    ],
    [
      'Error of OpenTelemetry’s default exponential histogram, from 1 ms to 100 s',
      'Less than 5%, with 160 buckets',
      'otel-metrics-sdk',
    ],
  ])('%s', (label, value, source) => {
    expect(LESSON).toMatch(
      new RegExp(
        `label: ${literal(label)}\\n\\s+value: '${literal(value)}'\\n\\s+illustrative: false\\n\\s+sourceId: ${source}\\n`,
      ),
    );
  });

  test('native histograms are stable, but not switched on by default', () => {
    expect(LESSON).toMatch(/stable since version 3\.8, but you still have to turn on scraping/);
    expect(LESSON).toMatch(/names Go and Java <Cite id="prom-types"/);
  });

  test('whole-number boundaries are written as Prometheus 3 stores them', () => {
    expect(LESSON).toContain('a whole number is stored as `le="1.0"`');
    expect(JSON.stringify(quiz)).not.toMatch(/le=\\"\d+\\"/);
  });

  test('RED is credited to Tom Wilkie, and USE to Brendan Gregg', () => {
    const by = row('By ');
    expect(by[1]).toMatch(/Tom Wilkie.*2018.*red-method/);
    expect(by[2]).toMatch(/Brendan Gregg.*use-method/);
  });

  test('the restarted counter adds up', () => {
    const samples = [160, 220, 20, 80, 140];
    const steps = samples.slice(1).map((v, i) => {
      const before = samples[i] ?? 0;
      return v < before ? v : v - before;
    });
    const total = steps.reduce((sum, step) => sum + step, 0);
    expect(LESSON).toContain(samples.join(', '));
    expect(LESSON).toContain(`counts ${steps.join(' + ')} = ${String(total)}`);
  });

  test('the wide and the narrow bucket give the p99 in the text', () => {
    const wide = estimate(0.99, [
      [0.1, 800],
      [0.5, 970],
      [2.5, 1000],
      [Infinity, 1000],
    ]);
    const narrow = estimate(0.99, [
      [0.1, 800],
      [0.5, 970],
      [0.75, 1000],
      [2.5, 1000],
      [Infinity, 1000],
    ]);
    expect(LESSON).toContain(`(990 − 970) ÷ 30 = ${wide.toFixed(2)} s`);
    expect(LESSON).toContain(`(990 − 970) ÷ 30 = ${narrow.toFixed(2)} s`);
    expect(wide - 0.7).toBeGreaterThan(1);
  });

  test('the average of two percentiles is wrong in both directions', () => {
    const all = (a: number, b: number): number[] => [
      ...Array<number>(a).fill(100),
      ...Array<number>(b).fill(900),
    ];
    const truth = row('**True p99');
    expect(truth[1]).toBe(`**${gb(exact(0.99, all(1900, 100)))} ms**`);
    expect(truth[2]).toBe(`**${gb(exact(0.99, all(1900, 10)))} ms**`);
    expect(row('Average of the two')[1]).toBe(`${gb((100 + 900) / 2)} ms`);
    const share = row('Share of slow');
    expect(share[1]).toBe(`${gb((100 / 2000) * 100)}%`);
    expect(share[2]).toBe(`${((10 / 1910) * 100).toFixed(1)}%`);
  });

  test('the series multiply', () => {
    const perSet = 14 + 3;
    expect(LESSON).toContain(`that makes ${gb(perSet)} series for each combination`);
    expect(row('5 routes')[2]).toBe(gb(5 * 4 * perSet));
    expect(row('The same, on 6 copies')[2]).toBe(gb(5 * 4 * perSet * 6));
    expect(row('Somebody adds')[2]).toBe(gb(5 * 4 * perSet * 6 * 4000));
  });

  test('the scenario’s dashboard really looked harmless', () => {
    const healthy = estimate(0.99, [
      [0.1, 0.975],
      [0.25, 1],
      [0.5, 1],
      [1, 1],
      [Infinity, 1],
    ]);
    const depot31 = estimate(0.99, [
      [0.25, 0.3],
      [1, 0.3],
      [Infinity, 1],
    ]);
    expect(healthy * 1000).toBeCloseTo(190);
    expect(depot31).toBe(1);
    const averaged = (39 * 190 + 1000) / 40;
    expect(row('p99, all depots').slice(1)).toEqual(['190 ms', `${gb(Math.round(averaged))} ms`]);

    const mean31 = 0.7 * 3 + 0.3 * 0.07;
    expect(LESSON).toContain(`the sum divided by the count is ${mean31.toFixed(2)} seconds`);
    const mean = 0.016 * mean31 + 0.984 * 0.07;
    expect(LESSON).toMatch(
      new RegExp(`\\| Average\\s+\\| 70 ms\\s+\\| ${gb(Math.round(mean * 1000))} ms`),
    );
  });

  test('one depot is enough to miss the target, and to push the p99 off the scale', () => {
    const slow = 0.016 * 0.7;
    expect(slow).toBeGreaterThan(0.01);
    expect(LESSON).toContain(`its slow ones are ${(slow * 100).toFixed(2)}% of the total`);
    expect(LESSON).toContain(
      `In total, ${((1 - slow) * 100).toFixed(2)}% of the lookups were good`,
    );
  });

  test('in `routing`, the slow calls disappear among the others', () => {
    const slowPerSecond = 20 * 0.016 * 0.7;
    expect(LESSON).toContain(`${((slowPerSecond / 200) * 100).toFixed(2)}% of everything`);
    expect(Math.round((slowPerSecond * 3600) / 100) * 100).toBe(800);
    expect(LESSON).toContain('about 800 **an hour**');
    const slow = 0.0112;
    const lane = estimate(0.99, [
      [1, 1 - slow],
      [2.5, 1 - slow * 0.6],
      [5, 1],
      [Infinity, 1],
    ]);
    expect(lane).toBeCloseTo(1.4, 1);
  });

  test('the waiting explains the late lorry', () => {
    const parcels = 20 * 0.016 * 3600 * 5;
    const minutes = (parcels * 0.7 * (3 - 0.07)) / 8 / 60;
    expect(Math.round(minutes)).toBe(25);
  });

  test('the new boundaries and the refused label cost what the lesson says', () => {
    const series = (values: number, boundaries: number): number =>
      values * 2 * 6 * (boundaries + 3);
    expect(LESSON).toContain(`from ${gb(series(40, 5))} to ${gb(series(40, 8))} series`);
    expect(LESSON).toContain(`that would be ${gb(series(4000, 8))} series`);
    expect(LESSON).toContain('buckets: [0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10]');
  });
});

describe('Observability lesson 3 quiz', () => {
  test('question 1: the estimate cannot decide the promise', () => {
    const estimated = quiz.q1.options.find((option) => option.id === 'B');
    const share = 95.5 + (99.7 - 95.5) * ((0.3 - 0.25) / (0.5 - 0.25));
    expect(estimated?.why).toContain(`${share.toFixed(1)}%`);
    expect(estimated?.why).toContain(`holds ${(99.7 - 95.5).toFixed(1)}%`);
  });

  test('question 2: one bucket from 0 to 5 seconds gives the table', () => {
    const one: Buckets = [
      [0, 0],
      [5, 1000],
      [10, 1000],
      [Infinity, 1000],
    ];
    for (const phi of [0.5, 0.95, 0.99]) {
      expect(quiz.q2.prompt).toContain(`${gb(Math.round(estimate(phi, one) * 1000))} ms`);
    }
    expect(Math.round((75 * 2.5) / 10) * 10).toBe(190);
    expect(quiz.q2.modelAnswer).toContain('about 190 requests would be in progress');
  });

  test('question 3: the series add up', () => {
    const each = 3 * 11 + 3 * 3 + 3 * 2 * 11 + 1;
    expect(quiz.q3.modelAnswer).toContain(
      `that is ${gb(each)}, and ${gb(each * 4)} for four copies`,
    );
    expect(((each * 4 * 4000) / 1e6).toFixed(1)).toBe('1.7');
  });
});
