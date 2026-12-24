import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';

// Every sourced figure here was checked against its source in December 2026.

const LESSON = readFileSync(
  new URL(
    '../../content/lessons/harness-engineering/07-verification-harnesses.mdx',
    import.meta.url,
  ),
  'utf8',
);
const literal = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

describe('Harness lesson 7 figures', () => {
  test.each([
    [
      'Tasks where one leading model cheated when the tests contradicted the specification, 2025',
      '76%',
    ],
    [
      'Cheating by the same models when the tests were hidden',
      'Near zero, but honest results also got worse',
    ],
    [
      'Agreement of a strong model judge with people, 2023',
      'Over 80%, about the same as between people',
    ],
    [
      'Audited hard tasks in a respected benchmark with faulty tests or descriptions',
      '59.4% of 138',
    ],
    ['Chance that an agent with 75% success passes three times in a row', '≈42%'],
    [
      'Wrong work accepted after one attempt, and after up to three, in the example below',
      '4%, then 6%',
    ],
  ])('%s', (label, value) => {
    expect(LESSON).toMatch(new RegExp(`label: ${literal(label)}\\n\\s+value: '${literal(value)}'`));
  });

  test('the retry table is right', () => {
    const right = 0.6;
    const wrong = 0.4 * 0.1;
    const stopped = 1 - right - wrong;
    const attempts = 1 + stopped + stopped ** 2;
    const percent = [right, right * attempts, wrong, wrong * attempts, stopped, stopped ** 3].map(
      (share) => `${String(Math.round(share * 100))}%`,
    );
    expect(percent).toEqual(['60%', '89%', '4%', '6%', '36%', '5%']);
    expect(LESSON).toMatch(/\| Right, and accepted +\| 60% +\| 89% +\|/);
    expect(LESSON).toMatch(/\| \*\*Wrong, and accepted\*\* +\| \*\*4%\*\* +\| \*\*6%\*\* +\|/);
    expect(LESSON).toMatch(/\| Stopped, sent to a person +\| 36% +\| 5% +\|/);
  });

  test('three passes in a row at 75% happen about 42% of the time', () => {
    expect(Math.round(0.75 ** 3 * 100)).toBe(42);
  });

  // The fall from 92% to 1% was measured on one of the two task sets, not on both.
  test('the effect of the prompt says where it was measured', () => {
    expect(LESSON).toMatch(
      /on small puzzles, from 92% to 1%.*much smaller one on real repositories/,
    );
  });
});
