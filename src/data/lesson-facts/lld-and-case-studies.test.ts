import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import caseCards from '../flashcards/topics/case-studies';
import patternCards from '../flashcards/topics/structural-design-patterns';
import quiz from '../quizzes/lld-and-case-studies';

const L9 = readFileSync(
  new URL('../../content/lessons/foundations/09-lld-and-case-studies.mdx', import.meta.url),
  'utf8',
);
const cards = [...patternCards, ...caseCards].map((c) => `${c.front}\n${c.back}`).join('\n');
const between = (start: string, end: string): string => {
  const from = L9.indexOf(start);
  expect(from, start).toBeGreaterThan(-1);
  return L9.slice(from, L9.indexOf(end, from + start.length));
};

/** Figures the lesson prints, with the source each comes from (quotes: see the archived tests). */
const FIGURES = [
  ['20+ local payment methods in 14 months', 'https://airbnb.tech/payments/pay-as-a-local/'],
  ['Up to 255 characters', 'https://docs.stripe.com/api/idempotent_requests'],
  ['at least 24 hours', 'https://docs.stripe.com/api/idempotent_requests'],
  ['Up to 64 characters', 'https://docs.adyen.com/development-resources/api-idempotency/'],
  ['7 to 14 days', 'https://docs.adyen.com/development-resources/api-idempotency/'],
  ['levels 0 to 30, down to about 1 cm', 'https://s2geometry.io/devguide/s2cell_hierarchy'],
] as const;

describe('Lesson 9 facts', () => {
  test.each(FIGURES)('“%s” is printed, and its source is listed', (printed, source) => {
    expect(L9).toContain(printed);
    expect(L9).toContain(`url: ${source}\n`);
  });

  test('the decorators proposal is dated and unfinished, never called stage 3', () => {
    expect(L9).toMatch(/Stage 2\.7 in December 2026, so not finished/);
    expect(L9).toMatch(/since 5\.0, in March 2023/);
    expect(`${L9}\n${cards}`).not.toMatch(/stage 3/i);
  });

  test('our own readings are marked as ours: middleware, V8, Liskov’s rule, Airbnb', () => {
    expect(L9).toMatch(/is only loosely a decorator/);
    expect(L9).toMatch(/The comparison is ours, not V8’s/);
    expect(L9).toMatch(/As a working rule, in our words/);
    expect(L9).toMatch(/Reading its plugins as adapters is our inference/);
  });

  test('the lazy proxy forgets a failed import, so the next query tries again', () => {
    expect(between('class LazySearch', '```')).toMatch(/this\.#real = undefined/);
  });

  test('no update frequency is attributed to a company', () => {
    expect(L9).toMatch(/assumptions for the exercise, not any company’s figures/);
    expect(L9).not.toMatch(/Uber|Lyft/);
  });

  test('Stripe’s pruning is “may”, and a retry after it can, not must, charge twice', () => {
    expect(L9).toMatch(/May be removed once at least 24 hours old/);
    expect(L9).toMatch(/can be a double charge/);
    expect(L9).not.toMatch(/is a double charge/);
    expect(L9).toMatch(/not checked across regional endpoints/);
  });

  test('a receipt email needs the receiver to de-duplicate; the send–record window is named', () => {
    const limits = between('Your key table covers', '<Compare');
    expect(limits).toMatch(/window between sending and recording/);
    expect(limits).toMatch(/de-duplicates on your key/);
  });

  test('the failed region is fenced without its cooperation', () => {
    const fence = between('**Fence, then promote.**', '4. **');
    expect(fence).toMatch(/cannot ask an unreachable region to stop/);
    expect(fence).toMatch(/credentials/);
    expect(fence).toMatch(/leadership term/);
  });

  test('yen amounts have no minor unit', () => {
    expect(L9).toMatch(/you send Stripe 500 to charge ¥500/);
  });

  test('the sums hold: position writes, and the load and downtime in the quiz', () => {
    expect(1_000_000 / 4).toBe(250_000);
    expect(L9).toMatch(/1,000,000 ÷ 4 = \*\*250,000 writes a second\*\*/);
    expect(3_000 / 5).toBe(600);
    expect(quiz.q3.modelAnswer).toMatch(/= 600 position writes a second/);
    expect(Math.round(30 * 24 * 60 * 0.001)).toBe(43);
    expect(quiz.q3.modelAnswer).toMatch(/about 43 minutes/);
  });
});
