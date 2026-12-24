import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';

// Every sourced figure here was checked against its source in December 2026.

const LESSON = readFileSync(
  new URL(
    '../../content/lessons/application-security/05-api-and-service-security.mdx',
    import.meta.url,
  ),
  'utf8',
);
const literal = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

describe('Security lesson 5 figures', () => {
  test.each([
    ['Default time window for a signed webhook in Stripe’s libraries', '5 minutes'],
    ['Time to answer a webhook from GitHub before it counts as failed', '10 seconds'],
    [
      'Longest time that Stripe keeps an old key valid beside its replacement, when you rotate it in the dashboard',
      '7 days',
    ],
    ['Least randomness for a secret that no person has to type', '128 bits'],
  ])('%s', (label, value) => {
    expect(LESSON).toMatch(new RegExp(`label: ${literal(label)}\\n\\s+value: '${literal(value)}'`));
  });

  test.each([
    ['RFC 2104', 'February 1997'],
    ['RFC 6585', 'April 2012'],
    ['RFC 6749', 'October 2012'],
    ['RFC 6819', 'January 2013'],
    ['RFC 8693', 'January 2020'],
    ['RFC 8705', 'February 2020'],
    ['RFC 9421', 'February 2024'],
    ['RFC 9700', 'January 2025'],
    ['SP 800-207', 'August 2020'],
  ])('%s is dated %s', (document, date) => {
    expect(LESSON).toMatch(new RegExp(`title: '${literal(document)}: .*\\(${date}\\)'`));
  });

  test('the prose gives the same figures as the list', () => {
    expect(LESSON).toMatch(/at least 128 bits/);
    expect(LESSON).toMatch(/up to seven days when you rotate in its dashboard/);
    expect(LESSON).toMatch(/libraries allow five minutes by default/);
    expect(LESSON).toMatch(/GitHub gives you ten seconds/);
    expect(LESSON).toMatch(/allowed three sign-in attempts a minute/);
  });

  test('the sample code uses the five-minute window, and says 300 seconds once', () => {
    expect(LESSON.match(/TOLERANCE_SECONDS = 300;/g)).toHaveLength(1);
  });

  test('the loss in the scenario is eleven invoices of £4,900', () => {
    expect(LESSON).toMatch(/writes an invoice for £4,900/);
    expect(LESSON).toMatch(/repeats it with ten more invoices/);
    expect(LESSON).toMatch(/£53,900 is gone\. <Illustrative \/>/);
    expect(11 * 4_900).toBe(53_900);
  });
});
