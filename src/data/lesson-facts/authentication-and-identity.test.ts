import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';

// Every sourced figure, version and status here was checked against its source in December 2026.

const LESSON = readFileSync(
  new URL(
    '../../content/lessons/application-security/02-authentication-and-identity.mdx',
    import.meta.url,
  ),
  'utf8',
);
const literal = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** The cells of one table row, found by its first cell. */
function row(first: string): string[] {
  const line = new RegExp(`^\\| ${literal(first)} +\\|(.*)\\|$`, 'm').exec(LESSON)?.[1] ?? '';
  return line.split('|').map((cell) => cell.trim());
}

describe('Security lesson 2 figures', () => {
  test.each([
    [
      'Shortest password NIST allows when it is the only factor (8 as part of multi-factor)',
      '15 characters',
    ],
    ['Most failed attempts in a row that NIST allows before an authenticator is disabled', '100'],
    ['OWASP’s minimum for Argon2id', '19 MiB of memory, 2 iterations, parallelism of 1'],
    ['OWASP’s minimum size for a session ID that you create yourself', '128 bits'],
    ['NIST’s limits for a session with two factors', '24 hours in total, 1 hour idle'],
  ])('%s', (label, value) => {
    expect(LESSON).toMatch(new RegExp(`label: ${literal(label)}\\n\\s+value: '${literal(value)}'`));
  });

  test('password hash settings match the OWASP cheat sheet', () => {
    expect(row('**Argon2id**')[0]).toBe('19 MiB of memory, 2 iterations, parallelism of 1');
    expect(row('**scrypt**')[0]).toBe('Cost 2^17, block size 8, parallelism of 1');
    expect(row('**bcrypt**')[0]).toBe('Work factor of 10');
    expect(row('**bcrypt**')[1]).toContain('72 bytes');
  });

  test('NIST password rules', () => {
    expect(LESSON).toContain('at least 15 characters if the password is the only factor, or 8');
    expect(LESSON).toContain('Accept at least 64.');
    expect(LESSON).toContain('**No composition rules,** and **no change on a schedule.**');
  });

  test('only passkeys and security keys stop a false site', () => {
    expect(row('Stops a false site')).toEqual(['No', 'No', 'No', '**Yes**']);
  });

  test('current versions of the standards', () => {
    expect(LESSON).toContain('SP 800-63B-4');
    expect(LESSON).toContain('Web Authentication, Level 3 (W3C Recommendation, 25 August 2026)');
    expect(LESSON).toContain(
      'RFC 9700: Best Current Practice for OAuth 2.0 Security (January 2025)',
    );
    expect(LESSON).toContain('RFC 8725: JSON Web Token Best Current Practices (February 2020)');
    // The browser-based apps draft became an RFC in August 2026.
    expect(LESSON).toContain('RFC 10017: OAuth 2.0 for Browser-Based Applications (August 2026)');
  });

  test('drafts that are not RFCs yet are called drafts', () => {
    expect(LESSON).toMatch(/In December 2026 it is still a draft <Cite id="oauth21" \/>/);
    expect(LESSON).toMatch(
      /its replacement is approved, but not yet published <Cite id="rfc8725bis" \/>/,
    );
    expect(LESSON).toMatch(/not yet published as an RFC in December 2026 <Cite id="cookies" \/>/);
  });

  test('words quoted from the standards', () => {
    expect(LESSON).toContain('“SHALL NOT be considered phishing-resistant”');
    expect(LESSON).toContain('“MUST NOT be used”');
    expect(LESSON).toContain('“needlessly complex”');
  });

  test('a hundred Argon2id hashes at once need about 1.9 GiB', () => {
    expect((100 * 19) / 1024).toBeCloseTo(1.9, 1);
    expect(LESSON).toContain('about 1.9 GiB at 19 MiB each');
  });
});
