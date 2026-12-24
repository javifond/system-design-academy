import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';

// Every figure and quotation here was checked against its source in December 2026.

const LESSON = readFileSync(
  new URL(
    '../../content/lessons/harness-engineering/01-prompt-context-harness.mdx',
    import.meta.url,
  ),
  'utf8',
);
const literal = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

describe('Harness lesson 1 figures', () => {
  test.each([
    ['SWE-bench Lite tasks solved in 2024 by one model with only a shell', '11.00%'],
    ['The same model with SWE-agent’s purpose-built interface', '18.00%'],
    ['SWE-agent with the syntax check removed from its edit tool', '15.0%'],
    ['Anthropic’s game-maker test, one agent alone', '20 minutes, $9'],
    ['The same request with a full harness', '6 hours, $200'],
    [
      'OpenAI’s agent-written product after five months',
      'About a million lines and 1,500 merged pull requests',
    ],
    ['Length of the instruction file in that repository', 'About 100 lines'],
  ])('%s', (label, value) => {
    expect(LESSON).toMatch(new RegExp(`label: ${literal(label)}\\n\\s+value: '${literal(value)}'`));
  });

  test('the compliance sum is right, and marked as illustrative', () => {
    expect(Math.round(0.95 ** 20 * 100)).toBe(36);
    expect(LESSON).toMatch(/0\.95²⁰ ≈ 36%\. <Illustrative \/>/);
  });

  // The paper’s abstract gives “10.7 percentage points”, which is measured against a weaker
  // baseline than the shell-only agent in this comparison.
  test('the SWE-agent comparison does not use the 10.7-point figure', () => {
    expect(LESSON).not.toMatch(/10\.7/);
  });
});

describe('Harness lesson 1 wording', () => {
  test('the six-part split is presented as a teaching model', () => {
    expect(LESSON).toMatch(/teaching model, not an industry standard/);
  });

  test('OpenAI is not credited with a definition of harness engineering', () => {
    expect(LESSON).toMatch(/put “harness engineering” in its title without defining it/);
  });

  test('the stop-hook limit says when it applies', () => {
    expect(LESSON).toMatch(/eight times in a row with no tool call in between/);
  });
});
