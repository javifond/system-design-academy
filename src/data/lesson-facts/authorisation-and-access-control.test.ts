import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';

// Every sourced figure here was checked against its source in December 2026.

const LESSON = readFileSync(
  new URL(
    '../../content/lessons/application-security/03-authorisation-and-access-control.mdx',
    import.meta.url,
  ),
  'utf8',
);
const FLAT = LESSON.replace(/\s+/g, ' ');
const literal = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

describe('Security lesson 3 figures', () => {
  test.each([
    ['Position of “Broken Access Control” in the OWASP Top 10 for 2025', '1'],
    [
      'Occurrences of broken access control in the data for that list, the most of any category',
      '1,839,701',
    ],
    ['Access control lists stored in Google’s Zanzibar, in 2019', 'More than 2 trillion'],
    ['Time in which Zanzibar answered 95% of its checks, in 2019', 'Within 10 ms'],
    [
      'Tests for 70 routes that name a record, two companies and three roles, in this lesson’s scenario',
      '420',
    ],
  ])('%s', (label, value) => {
    expect(LESSON).toMatch(new RegExp(`label: ${literal(label)}\\n\\s+value: '${literal(value)}'`));
  });

  test('the OWASP 2025 data is quoted as its table gives it', () => {
    expect(LESSON).toContain('covers 40 kinds of weakness');
    expect(LESSON).toContain('1,839,701 <Cite id="owasp-a01" />');
    expect(LESSON).toContain('an average incidence rate of 3.74%');
  });

  test('standards keep their numbers and dates', () => {
    expect(FLAT).toContain(
      'formalised it in 1992, and it became an American national standard in 2004, revised in 2012 <Cite id="nist-rbac" />',
    );
    expect(LESSON).toContain(
      'SP 800-162: Guide to Attribute Based Access Control (January 2014, updated August 2019)',
    );
    expect(LESSON).toContain('Application Security Verification Standard 5.0.0, chapter V8');
    expect(LESSON).toContain('RFC 9110: HTTP Semantics (June 2022)');
  });

  test('row-level security: who skips it, and how the company is set', () => {
    expect(LESSON).toMatch(/Superusers and roles with `BYPASSRLS` always do/);
    expect(LESSON).toContain('ALTER TABLE invoices FORCE ROW LEVEL SECURITY;');
    expect(LESSON).toContain("set_config('app.company_id', $1, true)");
  });

  test('the scenario’s test count adds up', () => {
    expect(LESSON).toMatch(
      /70 routes that name a record, two companies, three roles, 420 tests <Illustrative \/>/,
    );
    expect(70 * 2 * 3).toBe(420);
  });
});
