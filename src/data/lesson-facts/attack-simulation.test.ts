import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import flashcards from '../flashcards/attack-simulation';
import quiz from '../quizzes/attack-simulation';

// Every sourced figure here was checked against its source in December 2026.

const LESSON = readFileSync(
  new URL('../../content/lessons/security-testing/09-attack-simulation.mdx', import.meta.url),
  'utf8',
);
const literal = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const format = (n: number): string => n.toLocaleString('en-GB');

/** The rows of the table that starts at a heading or title, as trimmed cells. */
function rows(after: string): string[][] {
  const lines = LESSON.slice(LESSON.indexOf(after)).split('\n').slice(1);
  const start = lines.findIndex((l) => l.startsWith('|'));
  const length = lines.slice(start).findIndex((l) => !l.startsWith('|'));
  return lines.slice(start + 2, start + length).map((l) =>
    l
      .split('|')
      .slice(1, -1)
      .map((cell) => cell.trim().replaceAll('*', '')),
  );
}

describe('Security testing lesson 9 figures', () => {
  test.each([
    [
      'Span status of a server that refused a request with a 4xx answer',
      'Unset, not Error',
      'otel-http',
    ],
    [
      'ATT&CK version that was current in December 2026',
      'v20.2, since 13 October 2026',
      'attack-versions',
    ],
  ])('%s', (label, value, source) => {
    expect(LESSON).toMatch(
      new RegExp(
        `label: ${literal(label)}\\n\\s+value: '${literal(value)}'\\n\\s+illustrative: false\\n\\s+sourceId: ${source}\\n`,
      ),
    );
  });

  test('a refusal is not an error, so denials need a policy of their own', () => {
    expect(LESSON).toContain('the span status “MUST be left unset” on the server’s side');
    expect(LESSON).toContain('string_attribute: { key: carshare.authz.decision, values: [deny] }');
    const kept = rows('What the sampler kept');
    expect(kept.map((r) => r[2])).toEqual(['Lost', 'Kept, by accident', 'Kept']);
    expect(kept.map((r) => r[3])).toEqual(['Kept', 'Kept', 'Kept']);
  });

  test('the pattern of the policy matches the run IDs in the lesson', () => {
    const pattern = /values: \['(\^\(run\|sim\)[^']+)'\]/.exec(LESSON)?.[1] ?? '';
    for (const id of ['run-0412', 'run-0413', 'sim-0001', 'sim-0002']) {
      expect(LESSON).toContain(id);
      expect(id).toMatch(new RegExp(pattern));
    }
  });

  test('versions of the tools and specifications', () => {
    expect(LESSON).toContain('version 0.6.1 of the processor');
    expect(LESSON).toContain('HTTP instrumentation 0.303 for Node.js and Collector 0.167');
    expect(LESSON).toContain('Sigma rules specification, version 2.1.0 (August 2025)');
    expect(LESSON).toContain('`sigma-cli` 4.2');
  });

  test('run-0412 has the shared numbers', () => {
    expect(LESSON).toContain('On Wednesday 14 October 2026, from 02:00 to 02:40');
    expect(new Date('2026-10-14T12:00:00Z').getUTCDay()).toBe(3);
    expect(LESSON).toContain('The run ID is `run-0412`, the seed is 4127');
    expect(LESSON).toContain('from 0.2 to 3 seconds');
    expect(100_000 / (40 * 60)).toBeCloseTo(41.7, 1);
    expect(100_000 * 8).toBe(800_000);
    expect((800_000 * 1000) / 1e9).toBe(0.8);
    expect(LESSON).toContain('800,000 spans, 0.8 GB');
    expect(LESSON).toMatch(/503 {5}bookings +pool_timeout +- +1,180\n/);
    expect(LESSON).toMatch(/500 {5}vehicles +position_missing +- +96\n/);
    expect(LESSON).toMatch(/200 {5}- +- +cancelled_unlocked +24\n/);
    expect(1180 + 96 + 24).toBe(1300);
  });

  test('an errors-only sampler loses the 24', () => {
    const kept = format(1180 + 96);
    expect(LESSON).toContain(`would have kept ${kept} of the 1,300 traces`);
    expect(flashcards.find((c) => c.id === 'a9-errors-only')?.back).toContain(kept);
  });

  test('the cancellation lies inside the wait for the deposit', () => {
    expect(LESSON).toMatch(/POST \/holds +0\.03 to 3\.04 s/);
    expect(LESSON).toMatch(/UPDATE booking: cancelled +1\.43 s/);
    expect(LESSON).toMatch(/UPDATE booking: unlocked +3\.05 s/);
  });

  test('the fix writes only where the state is still reserved', () => {
    expect(LESSON).toContain(
      "UPDATE bookings SET state = 'unlocked' WHERE id = ? AND state = 'reserved'",
    );
  });

  test('six signs: four recorded, three stored, two alerted, one seen', () => {
    const signs = rows('sim-0001: six signs');
    const yes = (column: number) =>
      signs.filter((s) => s[column] === 'Yes' || s[column]?.startsWith('After')).length;
    expect(signs).toHaveLength(6);
    expect([3, 4, 5, 6, 7].map(yes)).toEqual([4, 3, 2, 2, 1]);
    // The broken link is the first one that is missing.
    const links = ['Recorded', 'Stored', 'Matched', 'Alerted', 'Seen'];
    for (const s of signs) {
      expect(s[8]).toBe(links.find((_, i) => s[i + 3] === 'No') ?? 'None');
    }
    expect(LESSON).toContain(
      'All six happened, four were recorded, three stored, two alerted, and one was seen',
    );
  });

  test('the dates of the scenario fall on the days that it names', () => {
    const day = (date: string) => new Date(`${date}T12:00:00Z`).getUTCDay();
    expect(day('2026-10-22')).toBe(4);
    expect(day('2026-10-29')).toBe(4);
    expect(LESSON).toContain('On Thursday 22 October, `sim-0001`');
    expect(LESSON).toContain('On Thursday 29 October');
  });

  test('the review names all nine lessons', () => {
    expect(rows('### The review, with all nine lessons').map((r) => r[0])).toEqual([
      'What a security test can prove',
      'Scope and rules of engagement',
      'Static and dynamic scanning',
      'Testing access rules and business logic',
      'Fuzzing and property-based tests',
      'Monkey testing under failure',
      'AI security testing agents',
      'Testing your own AI features',
      'Attack simulation and the evidence loop',
    ]);
  });

  test('the numbers of the quiz', () => {
    expect(quiz.q1.options.find((o) => o.correct)?.id).toBe('C');
    // Three real alerts and one of twelve signs a week.
    expect(quiz.q1.options[2]?.why).toContain('The phone rings about four times, of which three');
    expect(12 / 13).toBeCloseTo(0.92, 2); // twelve signs a quarter of 13 weeks: about one a week

    const perAddress = 1900 / 3 / (52 - 38);
    expect(Math.round(perAddress)).toBe(45);
    expect(perAddress * 5).toBeGreaterThan(200);
    // An event that needs 8 minutes is 3 minutes too old for a window of 5.
    expect(8 - 5).toBe(3);
    expect(quiz.q2.modelAnswer).toContain('it was already three minutes too old');
  });

  test('each open question has ten points', () => {
    for (const q of [quiz.q2, quiz.q3]) {
      expect(q.rubric.reduce((sum, r) => sum + r.points, 0)).toBe(10);
    }
  });
});
