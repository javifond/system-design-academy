import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import quiz from '../quizzes/production-debugging';

// Every sourced figure here was checked against its source in December 2026.

const LESSON = readFileSync(
  new URL('../../content/lessons/observability/07-production-debugging.mdx', import.meta.url),
  'utf8',
);
const literal = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** The table row whose first cell is the given text, as trimmed cells. */
function row(first: string): string[] {
  const rows = LESSON.split('\n')
    .filter((l) => l.startsWith('|'))
    .map((l) =>
      l
        .split('|')
        .slice(1, -1)
        .map((cell) => cell.trim()),
    );
  return rows.find((cells) => cells[0] === first) ?? [];
}

const minutes = (time: string): number => {
  const [h = 0, m = 0] = time.split(':').map(Number);
  return h * 60 + m;
};
const checks = (suspects: number): number => Math.ceil(Math.log2(suspects));

describe('Observability lesson 7 figures', () => {
  test.each([
    ['Checks that Git needs for 675 suspect commits', 'About 10', 'git-bisect'],
    ['Length of Roblox’s outage in October 2021', '73 hours', 'roblox-2021'],
    [
      'Cloudflare on 18 November 2025, from the first customer errors to the end of the main impact',
      '11:28 to 14:30 UTC, 3 hours 2 minutes',
      'cloudflare-2025',
    ],
  ])('%s', (label, value, source) => {
    expect(LESSON).toMatch(
      new RegExp(
        `label: ${literal(label)}\\n\\s+value: '${literal(value)}'\\n\\s+illustrative: false\\n\\s+sourceId: ${source}\\n`,
      ),
    );
  });

  test('the Cloudflare timeline is the one in the report', () => {
    expect(row('11:05')[1]).toContain('permissions');
    expect(row('11:28')[1]).toContain('first errors');
    expect(row('13:05')[1]).toContain('impact is reduced');
    expect(row('13:37')[1]).toContain('confident');
    expect(row('14:30')[1]).toContain('main impact is over');
    expect(row('17:06')[1]).toContain('All services');
    expect(minutes('14:30') - minutes('11:28')).toBe(3 * 60 + 2);
    expect(minutes('11:28') - minutes('11:05')).toBe(23);
    expect(LESSON).toContain('23 minutes before the first');
    expect(minutes('13:37') - minutes('13:05')).toBe(32);
    expect(LESSON).toContain('At 13:05, 32 minutes before');
  });

  test('the report is not made to say more than it does', () => {
    expect(LESSON).toMatch(/does not say which observation convinced the team/);
    expect(LESSON).toMatch(/The next table is ours, and it is easy to write afterwards/);
    expect(LESSON).toMatch(/hosted elsewhere and does not depend on Cloudflare/);
    expect(LESSON).toMatch(/That version had the problem too, but with less impact/);
  });

  test('exit code 125 means skip, and other codes up to 127 mean bad', () => {
    expect(LESSON).toMatch(/`0` is good, `1` to `127` is bad, and \*\*`125` means that this one/);
    expect(LESSON).toMatch(/npm run build .* \|\| exit 125/);
  });

  test('halving needs as many checks as the table says', () => {
    for (const suspects of [8, 100, 1000]) {
      expect(row(suspects.toLocaleString('en-GB'))[2]).toBe(String(checks(suspects)));
    }
    expect(checks(675)).toBe(10);
    expect(checks(12)).toBe(4);
    expect(LESSON).toContain('Four checks are enough for 12 releases');
  });

  test('the printed bisection is consistent with its story', () => {
    const run = [...LESSON.matchAll(/^\[[0-9a-f]{7}\] (.+?)\s{2,}(.+)$/gm)];
    expect(run).toHaveLength(9);
    expect(run.filter((r) => r[2]?.includes('125'))).toHaveLength(1);
    const price = (round: (kg: number) => number) => 450 + 80 * round(2.4);
    expect(price(Math.ceil)).toBe(690);
    expect(price(Math.round)).toBe(610);
    for (const [, name, result] of run) {
      const change = Number(/Change (\d+)/.exec(name ?? '')?.[1] ?? 71);
      if (change >= 48 && change <= 52) expect(result).toContain('125');
      else expect(result).toContain(change >= 71 ? '610' : '690');
    }
  });

  test('luck with a fault in 1 of 20 requests', () => {
    const luck = (tries: number) => 0.95 ** tries;
    expect(Math.round(luck(20) * 100)).toBe(36);
    expect(luck(58)).toBeGreaterThan(0.05);
    expect(luck(59)).toBeLessThan(0.05);
    expect(luck(134)).toBeGreaterThan(0.001);
    expect(luck(135)).toBeLessThan(0.001);
    expect(LESSON).toMatch(/36% of cases\. You need 59 /);
    expect(LESSON).toMatch(/135 tries for each/);
  });

  test('the example with 12 copies adds up', () => {
    expect(2 / 12).toBeCloseTo(1 / 6);
    expect((17 + 16) / 2 / 100).toBeCloseTo(1 / 6, 1);
    expect(minutes('19:16') - minutes('18:58')).toBe(18);
    expect(LESSON).toContain('eighteen minutes before the cause');
  });

  test('the numbers in the quiz add up', () => {
    const wrongOrder = quiz.q1.options.find((o) => o.id === 'B')?.why ?? '';
    expect(200 * 0.3).toBe(60);
    expect(wrongOrder).toContain((60 * 3 * 15).toLocaleString('en-GB'));
    expect(quiz.q2.prompt).toContain('1,790   (12.4%)');
    const share = 1790 / 14_400;
    expect((share * 100).toFixed(1)).toBe('12.4');
    // Both suspects lie within two standard errors, so the share cannot decide.
    const error = Math.sqrt((share * (1 - share)) / 14_400);
    expect(Math.abs(share - 1 / 8) / error).toBeLessThan(2);
    expect(Math.abs(share - 0.12) / error).toBeLessThan(2);
    expect((0.12 * 12.5).toFixed(1)).toBe('1.5');
  });
});
