import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';

// Every sourced figure here was checked against its source in December 2026.

const LESSON = readFileSync(
  new URL(
    '../../content/lessons/harness-engineering/06-permissions-and-sandboxing.mdx',
    import.meta.url,
  ),
  'utf8',
);
const literal = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

describe('Harness lesson 6 figures', () => {
  test.each([
    ['Fewer permission prompts with sandboxing, in Anthropic’s internal use, October 2025', '84%'],
    ['Harmless actions that Claude Code’s automatic reviewer blocked, of 10,000', '0.4%'],
    ['Real overeager actions that the same reviewer let through, of 52', '17%'],
    ['Order in which Claude Code checks its permission rules', 'Deny, then ask, then allow'],
    ['Prompts a person sees in a day, at 200 actions with one in five needing approval', '40'],
  ])('%s', (label, value) => {
    expect(LESSON).toMatch(new RegExp(`label: ${literal(label)}\\n\\s+value: '${literal(value)}'`));
  });

  test('the approval sum is right, and marked as illustrative', () => {
    expect(200 / 5).toBe(40);
    expect(LESSON).toMatch(/gives somebody 40 questions\. <Illustrative \/>/);
  });

  test('the 17% miss rate is given with its small sample', () => {
    expect(LESSON).toMatch(
      /missed 17% of real overeager ones\. That second set was small, at 52 cases/,
    );
  });
});
