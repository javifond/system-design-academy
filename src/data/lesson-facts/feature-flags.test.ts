import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';

// Every sourced figure here was checked against its source in December 2026.

const LESSON = readFileSync(
  new URL('../../content/lessons/testing-deployment/07-feature-flags.mdx', import.meta.url),
  'utf8',
);
const literal = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const count = (n: number): string => n.toLocaleString('en-GB');

/** The table row whose first cell starts with the given text, as trimmed cells. */
function row(start: string): string[] {
  const line = LESSON.split('\n').find((l) => l.startsWith(`| ${start}`)) ?? '';
  return line
    .split('|')
    .slice(1, -1)
    .map((cell) => cell.trim());
}

/** The same function as in the lesson. */
function bucket(flagKey: string, userId: string): number {
  const hash = createHash('sha256').update(`${flagKey}:${userId}`).digest();
  return hash.readUInt32BE(0) % 10_000;
}

describe('Testing and deployment lesson 7 figures', () => {
  test.each([
    [
      'Default lifetime of a flag in Unleash, for a release or an experiment, and for an operational change',
      '40 days, and 7 days',
      'unleash-types',
    ],
    [
      'Cleanup changes from Uber’s Piranha tool that were merged with no further edits',
      '65% (December 2017 to May 2019)',
      'piranha',
    ],
    [
      'Time until Google Cloud’s switch-off was fully rolled out, in its outage of 12 June 2025',
      'Within 40 minutes',
      'gcp-incident',
    ],
    [
      'Knight Capital’s loss on 1 August 2012, after about 45 minutes of wrong orders',
      'Over $460 million',
      'sec-order',
    ],
    ['Warning emails that Knight’s own system sent before the market opened', '97', 'sec-order'],
  ])('%s', (label, value, source) => {
    expect(LESSON).toMatch(
      new RegExp(
        `label: ${literal(label)}\\n\\s+value: '${literal(value)}'\\n\\s+illustrative: false\\n\\s+sourceId: ${source}\\n`,
      ),
    );
  });

  test('the lifetimes match Unleash’s table', () => {
    const lifetime = (kind: string): string | undefined => row(kind)[2];
    expect(lifetime('Release ')).toBe('40 days');
    expect(lifetime('Experiment ')).toBe('40 days');
    expect(lifetime('Operational ')).toBe('7 days');
    expect(lifetime('Kill switch ')).toBe('Permanent');
    expect(lifetime('Permission ')).toBe('Permanent');
  });

  test('the bucket counts are what the lesson’s own code gives', () => {
    expect(LESSON).toContain("createHash('sha256').update(`${flagKey}:${userId}`).digest()");
    expect(LESSON).toContain('hash.readUInt32BE(0) % 10_000');
    const users = Array.from({ length: 100_000 }, (_, i) => `user-${String(i)}`);
    const below = (key: string, limit: number): Set<string> =>
      new Set(users.filter((user) => bucket(key, user) < limit));
    const first = below('slots.new-picker', 500);
    const later = below('slots.new-picker', 2_500);
    const other = below('basket.new-totals', 500);
    expect([...first].every((user) => later.has(user))).toBe(true);
    const both = [...first].filter((user) => other.has(user)).length;

    expect(row('Who has `slots.new-picker` at 5%?')[1]).toBe(`${count(first.size)} users`);
    expect(row('Who has it at 25%?')[1]).toBe(`${count(later.size)} users`);
    expect(row('How many of the first group')[1]).toBe(`All ${count(first.size)}`);
    expect(row('Who has another flag')[1]).toBe(
      `${count(other.size)} users, ${String(both)} of them in both`,
    );
    expect(LESSON).toContain(`only ${String(both)} share both`);
  });

  test('the arithmetic of combinations', () => {
    expect(LESSON).toContain(`2¹⁰ = ${count(2 ** 10)} combinations`);
    expect(LESSON).toContain(`Twenty give ${count(2 ** 20)}`);
    expect(LESSON).toContain(`1 + 10 + 1 = ${String(1 + 10 + 1)} runs`);
  });

  test('the OpenFeature version, and its rule about defaults', () => {
    expect(LESSON.match(/OpenFeature specification v0\.9\.0/g)).toHaveLength(3);
    expect(LESSON).toContain(
      '“must always return the `default value` in the event of abnormal execution”',
    );
  });

  test('Google Cloud’s outage: cause, button ready, button rolled out', () => {
    expect(LESSON).toMatch(
      /12 June 2025.*within 10 minutes.*after about 25 minutes, and fully rolled out within 40/,
    );
  });

  test('Uber’s cleanup figures', () => {
    expect(LESSON).toMatch(/1,381 flags, over 85% of them compiled and passed the tests, and 65%/);
  });

  test('Knight Capital: the figures in the SEC’s order', () => {
    expect(LESSON).toContain('Release No. 34-70694, of 16 October 2013');
    expect(LESSON).toMatch(/stopped using it in 2003/);
    expect(LESSON).toMatch(/In 2005 Knight moved the part that counted executed shares/);
    expect(LESSON).toMatch(/\*\*From 27 July\.\*\*.*missed one of the eight/);
    expect(LESSON).toMatch(/about 8:01 a\.m\. Eastern Time.*There were 97 before.*opened at 9:30/);
    expect(LESSON).toMatch(/For 212 parent orders/);
    expect(LESSON).toMatch(
      /Over 4 million executions in 154 stocks, for more than 397 million shares\. Knight lost over \$460 million/,
    );
    expect(LESSON).toMatch(/penalty of \$12 million/);
    expect(LESSON).toMatch(/without admitting or denying its findings/);
  });

  test('Knight Capital: seven good servers and one missed, 89 minutes of warning', () => {
    expect(LESSON).toContain('"7 servers: new code"');
    expect(LESSON).toContain('"1 server: old code"');
    const warning = 9 * 60 + 30 - (8 * 60 + 1);
    expect(warning).toBe(89);
    expect(LESSON).toContain('almost an hour and a half before the opening');
  });
});
