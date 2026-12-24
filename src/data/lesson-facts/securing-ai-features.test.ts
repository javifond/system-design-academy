import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import quiz from '../quizzes/securing-ai-features';

// Every sourced figure here was checked against its source in December 2026.

const LESSON = readFileSync(
  new URL(
    '../../content/lessons/application-security/08-securing-ai-features.mdx',
    import.meta.url,
  ),
  'utf8',
);
const literal = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

describe('Security lesson 8 figures', () => {
  test.each([
    ['Position of prompt injection in the OWASP Top 10 for LLM Applications 2026', '1'],
    ['Published defences that attackers who adapted got past, of 12 tested, October 2025', '12'],
    [
      'Tasks solved on one benchmark, with the CaMeL design and with no defence, 2025',
      '77% and 84%',
    ],
    ['How long OpenAI keeps API abuse-monitoring logs by default, December 2026', 'Up to 30 days'],
    ['Hostile documents a month that pass a filter which stops 99 in 100, at 20 a day', '6'],
  ])('%s', (label, value) => {
    expect(LESSON).toMatch(new RegExp(`label: ${literal(label)}\\n\\s+value: '${literal(value)}'`));
  });

  test('the OWASP risks have their 2026 numbers, not those of 2025', () => {
    for (const title of [
      'LLM01:2026 Prompt Injection',
      'LLM02:2026 Sensitive Information Disclosure',
      'LLM03:2026 Excessive Agency',
      'LLM06:2026 Unbounded Consumption',
      'LLM08:2026 Hidden Context Exposure',
      'LLM09:2026 Vector and Embedding Weaknesses',
      'LLM10:2026 Improper Output Handling',
    ]) {
      expect(LESSON).toContain(`title: '${title}'`);
    }
    expect(LESSON).not.toMatch(/LLM\d\d:2025/);
  });

  test('figures in the text match the sources', () => {
    expect(LESSON).toMatch(/got past all 12 published defences .* more than 90% of the time/);
    expect(LESSON).toMatch(/solved 77% of the tasks in one benchmark, against 84%/);
    expect(LESSON).toMatch(/described six patterns with one principle/);
    expect(LESSON).toMatch(/kept for up to 30 days by default, or longer in some cases/);
    expect(LESSON).toMatch(/certain models require 30 days of retention/);
  });

  test('made-up sums add up', () => {
    expect(20 * 30 * 0.01).toBeCloseTo(6);
    expect(LESSON).toMatch(/Six still get through each month\. <Illustrative \/>/);
    expect(10 * 60 * 60 * 48 * 0.02).toBeCloseTo(34_560);
    expect(LESSON).toMatch(/costs £34,560\. <Illustrative \/>/);

    const hostile = 40_000 / 200;
    expect(hostile).toBe(200);
    expect(hostile * 0.01).toBeCloseTo(2);
    expect(quiz.q3.modelAnswer).toMatch(/200 hostile applications a day.*2 a day get through/);
    expect(40_000 * 0.01).toBeCloseTo(400);
    expect(quiz.q3.modelAnswer).toContain('£400 on a normal day');
    expect(500_000 * 0.01).toBeCloseTo(5_000);
    expect(quiz.q3.modelAnswer).toContain('could cost us £5,000');
  });
});
