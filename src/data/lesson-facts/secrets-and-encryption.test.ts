import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import quiz from '../quizzes/secrets-and-encryption';

// Every sourced figure here was checked against its source in December 2026.

const LESSON = readFileSync(
  new URL(
    '../../content/lessons/application-security/06-secrets-and-encryption.mdx',
    import.meta.url,
  ),
  'utf8',
);
const literal = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const bytes = (hex: string): Buffer => Buffer.from(hex.replaceAll(' ', ''), 'hex');
const xor = (a: Buffer, b: Buffer): Buffer => Buffer.from(a.map((byte, i) => byte ^ (b[i] ?? 0)));

describe('Security lesson 6 figures', () => {
  test.each([
    [
      'Most messages to encrypt with one AES-GCM key when nonces are random',
      '2^32, about 4.3 billion',
    ],
    ['NIST’s longest suggested time to keep encrypting with one data key', 'Up to 2 years'],
    ['Default period of automatic key rotation in AWS KMS', '365 days'],
    ['Waiting period before AWS KMS deletes a key', '7 to 30 days (default 30)'],
    [
      'Default AWS KMS limit for symmetric operations, per account and region',
      '10,000 to 100,000 a second',
    ],
    ['Lifetime of an AWS sign-in token for a database, in place of a password', '15 minutes'],
  ])('%s', (label, value) => {
    expect(LESSON).toMatch(new RegExp(`label: ${literal(label)}\\n\\s+value: '${literal(value)}'`));
  });

  test('standards are the current versions', () => {
    // RFC 9846 replaced RFC 8446 as the TLS 1.3 specification in July 2026.
    expect(LESSON).toContain('RFC 9846: The Transport Layer Security (TLS) Protocol Version 1.3');
    expect(LESSON).toContain('In August 2026, RFC 10024 defined how TLS 1.3 uses it');
    expect(LESSON).toContain('`ML-KEM`, in August 2024');
    expect(LESSON).toContain(
      'SP 800-57 Part 1 Rev. 5: Recommendation for Key Management (May 2020)',
    );
    expect(LESSON).toContain(
      'SP 800-88 Rev. 2: Guidelines for Media Sanitization (September 2025)',
    );
  });

  test('servers can read the new key version before any server writes it', () => {
    const steps = [...LESSON.matchAll(/^\| \d\. [^|]+\| ([^|]+)\| ([^|]+)\|/gm)]
      .map((m) => [m[1]?.trim(), m[2]?.trim()])
      .slice(0, 4);
    expect(steps).toEqual([
      ['1', '1 and 2'],
      ['2', '1 and 2'],
      ['2', '1 and 2'],
      ['2', '2'],
    ]);
  });
});

describe('Security lesson 6 code', () => {
  const key = randomBytes(32);
  const seal = (label: string, text: string) => {
    const nonce = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', key, nonce);
    cipher.setAAD(Buffer.from(label));
    const data = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()]);
    return { nonce, data, tag: cipher.getAuthTag() };
  };
  const open = (label: string, sealed: ReturnType<typeof seal>) => {
    const decipher = createDecipheriv('aes-256-gcm', key, sealed.nonce, { authTagLength: 16 });
    decipher.setAAD(Buffer.from(label));
    decipher.setAuthTag(sealed.tag);
    return Buffer.concat([decipher.update(sealed.data), decipher.final()]).toString('utf8');
  };

  test('a sealed value opens in its own row and fails in another', () => {
    const sealed = seal('company 81', 'secret');
    expect(open('company 81', sealed)).toBe('secret');
    expect(() => open('company 82', sealed)).toThrow();
  });

  test('the quiz helper leaks a salary, and its printed bytes give 14200', () => {
    const [hers = '', director = ''] = [
      ...quiz.q2.prompt.matchAll(/`((?:[0-9a-f]{2} ){7}[0-9a-f]{2})`/g),
    ].map((m) => m[1] ?? '');
    const difference = xor(bytes(hers), bytes(director));
    expect(xor(Buffer.from('00003150'), difference).toString()).toBe('00014200');

    const nonce = createHash('sha256').update('c_81').digest().subarray(0, 12);
    const flawed = (text: string) => createCipheriv('aes-256-gcm', key, nonce).update(text, 'utf8');
    expect(xor(flawed('00003150'), flawed('00014200'))).toEqual(difference);
  });

  test('the sums in question 3 hold', () => {
    expect(3000 * 20).toBe(60_000);
    expect((1200 * 40) / 300).toBe(160);
    expect(quiz.q3.modelAnswer).toContain('60,000 a second');
    expect(quiz.q3.modelAnswer).toContain('160 a second');
  });
});
