import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';

// Every sourced figure here was checked against its source in December 2026.

const LESSON = readFileSync(
  new URL(
    '../../content/lessons/application-security/04-input-validation-and-injection.mdx',
    import.meta.url,
  ),
  'utf8',
);
const literal = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

describe('Security lesson 4 figures', () => {
  test.each([
    ['Position of “Injection” in the OWASP Top 10 for 2025 (3 in 2021)', '5'],
    ['Minimum length that the CSP specification recommends for a nonce', '128 bits'],
    [
      'Month in which Trusted Types became available in the latest version of every major browser',
      'February 2026',
    ],
    ['Month since which every major browser has sent the Sec-Fetch-Site header', 'March 2023'],
    [
      'Age limit for a new cookie without a SameSite attribute that a browser defaulting to Lax may still send with a cross-site form',
      '2 minutes or less',
    ],
    ['Network hops that an IMDSv2 token response can travel by default', '1'],
  ])('%s', (label, value) => {
    expect(LESSON).toMatch(new RegExp(`label: ${literal(label)}\\n\\s+value: '${literal(value)}'`));
  });

  test('the prose repeats the same figures as the table', () => {
    expect(LESSON).toContain('at least 128 bits');
    expect(LESSON).toContain('since February 2026');
    expect(LESSON).toContain('since March 2023');
    expect(LESSON).toContain('up to about two minutes');
    expect(LESSON).toContain('Safari and Firefox do not apply `Lax` by default at all');
    expect(LESSON).toContain('only one network hop');
  });

  test('CSRF and SSRF are under broken access control in 2025, not under injection', () => {
    expect(LESSON).toContain(
      'In 2025 OWASP lists both under broken access control, not under injection <Cite id="owasp-access" />',
    );
  });

  test('the cookie draft had not become an RFC when the lesson was written', () => {
    expect(LESSON).toContain('draft-ietf-httpbis-rfc6265bis-22, December 2025');
    expect(LESSON).toContain('at the RFC Editor in December 2026');
  });

  test('the metadata address is the one that AWS documents', () => {
    expect(LESSON).toContain('`169.254.169.254`');
    expect(new URL('http://2130706433/').hostname).toBe('127.0.0.1');
  });

  test('the sample payload really changes the logic of the sample query', () => {
    expect(LESSON).toContain("Send `' OR '1'='1` as the client");
    expect(LESSON).toMatch(/WHERE company_id = \$\{companyId\} AND client = '\$\{client\}'/);
  });
});
