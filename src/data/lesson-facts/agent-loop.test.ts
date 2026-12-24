import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';

// Every sourced figure here was checked against its source in December 2026.

const LESSON = readFileSync(
  new URL('../../content/lessons/harness-engineering/02-agent-loop.mdx', import.meta.url),
  'utf8',
);
const literal = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

describe('Harness lesson 2 figures', () => {
  test.each([
    ['Default limit on turns, and on spend, in the Claude Agent SDK', 'None: you set both'],
    ['Tool calls in a typical Manus task, July 2025', 'About 50'],
    [
      'Backoff in the Claude client libraries when the server gives no wait time',
      'Exponential, from 0.5 to 8 seconds',
    ],
    ['Chance that 50 steps all succeed when each one is 99% reliable', '≈61%'],
    ['Input tokens over 50 steps, from 20,000 and growing by 2,000 a step', '3.45 million'],
  ])('%s', (label, value) => {
    expect(LESSON).toMatch(new RegExp(`label: ${literal(label)}\\n\\s+value: '${literal(value)}'`));
  });

  test('fifty steps at 99% all succeed about 61% of the time', () => {
    expect(Math.round(0.99 ** 50 * 100)).toBe(61);
    expect(LESSON).toMatch(/0\.99⁵⁰ ≈ 61%\. <Illustrative \/>/);
  });

  test('the input tokens of the 50-step run add up', () => {
    const steps = Array.from({ length: 50 }, (_, i) => 20_000 + 2_000 * i);
    expect(steps.reduce((sum, tokens) => sum + tokens, 0)).toBe(3_450_000);
    expect(LESSON).toMatch(/50 steps send 3\.45 million in total\. <Illustrative \/>/);
  });

  test('retries at three layers multiply', () => {
    expect(3 * 3 * 3).toBe(27);
    expect(LESSON).toMatch(/receives 27 calls\. <Illustrative \/>/);
  });
});
