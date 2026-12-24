import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';

// Every sourced figure here was checked against its source in December 2026.

const LESSON = readFileSync(
  new URL('../../content/lessons/harness-engineering/03-context-management.mdx', import.meta.url),
  'utf8',
);
const literal = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

describe('Harness lesson 3 figures', () => {
  test.each([
    ['Context window of the largest Claude models, December 2026', '1 million tokens'],
    ['Tokens saved by clearing old tool results in a 100-turn web search test', '84%'],
    [
      'Improvement in Anthropic’s agentic search test from clearing alone',
      '29%, or 39% with a memory tool as well',
    ],
    ['Typical size of a subagent’s summary', '1,000 to 2,000 tokens'],
    ['Default lifetime of a Claude prompt cache entry', '5 minutes, renewed each time it is used'],
    [
      'Price of a cached read against normal input, for most Claude models',
      'A tenth, or less on some newer models',
    ],
  ])('%s', (label, value) => {
    expect(LESSON).toMatch(new RegExp(`label: ${literal(label)}\\n\\s+value: '${literal(value)}'`));
  });

  test('the window budget adds up to 200,000, with action at 70% of the working space', () => {
    expect(6_000 + 10_000 + 4_000 + 20_000 + 160_000).toBe(200_000);
    expect(LESSON).toMatch(/\| 160,000 \| History and results\. Act at 70%, which is 112,000/);
    expect(Math.round(160_000 * 0.7)).toBe(112_000);
  });
});
