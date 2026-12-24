import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';

// Every sourced figure here was checked against its source in December 2026.

const LESSON = readFileSync(
  new URL(
    '../../content/lessons/harness-engineering/09-harness-iteration-and-capstone.mdx',
    import.meta.url,
  ),
  'utf8',
);
const literal = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

describe('Harness lesson 9 figures', () => {
  test.each([
    ['Tasks that are a good start for an evaluation set', '20 to 50, from real failures'],
    [
      'Benchmark differences that deserve doubt unless the set-up is documented and matched',
      'Under 3 percentage points',
    ],
    [
      'Time OpenAI’s team spent on cleaning up by hand, before it was automated',
      'Every Friday, 20% of the week',
    ],
    [
      'Effect of early-2025 AI tools on 16 experienced developers, measured',
      '19% slower, though they believed 20% faster',
    ],
    ['Typical random error on 50 tasks at a success rate of 60%', '≈7 percentage points'],
  ])('%s', (label, value) => {
    expect(LESSON).toMatch(new RegExp(`label: ${literal(label)}\\n\\s+value: '${literal(value)}'`));
  });

  test('the random error on 50 tasks is right, and marked as illustrative', () => {
    expect(Math.round(Math.sqrt((0.6 * 0.4) / 50) * 100)).toBe(7);
    expect(LESSON).toMatch(/about 7 percentage points\. <Illustrative \/>/);
  });

  test('the developer study is presented with its limits', () => {
    expect(LESSON).toMatch(/a snapshot of that time and setting, not a law/);
  });
});
