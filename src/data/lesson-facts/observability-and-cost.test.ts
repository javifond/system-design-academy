import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';

// Every sourced figure here was checked against its source in December 2026.

const LESSON = readFileSync(
  new URL(
    '../../content/lessons/harness-engineering/08-observability-and-cost.mdx',
    import.meta.url,
  ),
  'utf8',
);
const literal = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

describe('Harness lesson 8 figures', () => {
  test.each([
    [
      'Claude Sonnet 5.6, for each million tokens, December 2026',
      'Input $2, cache write $2.50, cache read $0.10, output $10',
    ],
    [
      'Average Claude Code cost in companies, for each developer on an active day',
      'About $13, and under $30 for 90% of users',
    ],
    [
      'Tokens used compared with a chat, in Anthropic’s data, June 2025',
      'Agents about 4×, multi-agent systems about 15×',
    ],
    ['Discount for work that can wait up to 24 hours, on the Claude batch service', '50%'],
    ['One 50-step run with a working cache, and with a broken one', '$0.88, or $8.88'],
    ['A million output tokens on a $12-an-hour GPU server, busy or 20% busy', '$2.22, or $11.11'],
  ])('%s', (label, value) => {
    expect(LESSON).toMatch(new RegExp(`label: ${literal(label)}\\n\\s+value: '${literal(value)}'`));
  });

  const dollars = (amount: number): string => `$${amount.toFixed(2)}`;

  test('the cost of the 50-step run is right for each state of the cache', () => {
    const price = { input: 2, write: 2.5, read: 0.1, output: 10 }; // $ for each million tokens
    const sent = 3.45;
    const written = 0.118; // 20,000 at the start, then 49 × 2,000
    const read = sent - written;
    const output = 0.025 * price.output;

    const inputs = [written * price.write + read * price.read, sent * price.input];
    expect(inputs.map(dollars)).toEqual(['$0.63', '$6.90']);
    const runs = [...inputs, sent * price.write].map((input) => dollars(input + output));
    expect(runs).toEqual(['$0.88', '$7.15', '$8.88']);
    for (const run of runs) expect(LESSON).toContain(`**${run}**`);
    expect(Math.round((read / sent) * 100)).toBe(97);
  });

  test('the GPU price for each million tokens is right', () => {
    const millionsAnHour = (1_500 * 3_600) / 1_000_000;
    expect(millionsAnHour).toBe(5.4);
    expect(dollars(12 / millionsAnHour)).toBe('$2.22');
    expect(dollars(12 / (millionsAnHour * 0.2))).toBe('$11.11');
  });

  test('the cost of an accepted task is right for both models', () => {
    const review = 100 * (12 / 60) * 60;
    expect(dollars((100 * 0.88 + review) / 60)).toBe('$21.47');
    expect(dollars((100 * 1.76 + review) / 75)).toBe('$18.35');
    expect(LESSON).toMatch(/\$1,288 ÷ 60 = \*\*\$21\.47\*\*/);
    expect(LESSON).toMatch(/÷ 75 = \$18\.35/);
  });

  test('the overspend in the scenario is right', () => {
    expect(400 * 3 * (8.88 - 0.88)).toBeCloseTo(9_600);
    expect(LESSON).toMatch(/400 × 3 × \$8 = \$9,600/);
  });
});
