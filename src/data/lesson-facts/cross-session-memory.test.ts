import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';

// Every sourced figure here was checked against its source in December 2026.

const LESSON = readFileSync(
  new URL('../../content/lessons/harness-engineering/05-cross-session-memory.mdx', import.meta.url),
  'utf8',
);
const literal = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

describe('Harness lesson 5 figures', () => {
  test.each([
    [
      'How much of its memory index Claude Code loads at the start of a session',
      'The first 200 lines or 25 KB, whichever comes first',
    ],
    ['Suggested length for a project instruction file in Claude Code', 'Under 200 lines'],
    ['Default size limit for project instruction files in Codex, January 2026', '32 KiB'],
    [
      'Decay of a memory’s recency score for each game hour in the Generative Agents study',
      '0.995',
    ],
    ['Correct notes left after 12 months, if 5% go out of date each month', '≈54%'],
  ])('%s', (label, value) => {
    expect(LESSON).toMatch(new RegExp(`label: ${literal(label)}\\n\\s+value: '${literal(value)}'`));
  });

  test('the decay sum is right, and marked as illustrative', () => {
    expect(Math.round(0.95 ** 12 * 100)).toBe(54);
    expect(LESSON).toMatch(/0\.95¹² ≈ 54% are still right\. <Illustrative \/>/);
  });
});
