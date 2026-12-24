import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';

// Every sourced figure here was checked against its source in December 2026.

const LESSON = readFileSync(
  new URL('../../content/lessons/harness-engineering/04-tools-and-mcp.mdx', import.meta.url),
  'utf8',
);
const literal = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

describe('Harness lesson 4 figures', () => {
  test.each([
    ['Tokens used by 58 tools from five MCP servers, before any work', 'About 55,000'],
    ['Fewer tokens when tools are found by search instead of loaded up front', '85%'],
    ['Claude Opus 4.5 on Anthropic’s MCP tests, before and after tool search', '79.5% to 88.1%'],
    ['Correct handling of complex parameters, before and after adding examples', '72% to 90%'],
    ['Largest tool response in Claude Code by default, September 2025', '25,000 tokens'],
    ['Current MCP protocol version, December 2026', '2026-07-28'],
    [
      'Integrations for 5 applications and 8 systems, without and with a shared protocol',
      '40, or 13',
    ],
  ])('%s', (label, value) => {
    expect(LESSON).toMatch(new RegExp(`label: ${literal(label)}\\n\\s+value: '${literal(value)}'`));
  });

  test('the integration sum is right, and marked as illustrative', () => {
    expect([5 * 8, 5 + 8]).toEqual([40, 13]);
    expect(LESSON).toMatch(/5 × 8 = 40 integrations.*5 \+ 8 = 13\. <Illustrative \/>/);
  });

  // Older articles teach these three as core features of the protocol.
  test('roots, sampling and logging are described as deprecated', () => {
    expect(LESSON).toMatch(/Roots, sampling and protocol logging.*are now deprecated/);
  });
});
