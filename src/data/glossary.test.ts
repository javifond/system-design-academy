import { describe, expect, test } from 'vitest';
import { buildTermIndex } from '../lib/acronyms';
import { GLOSSARY } from './glossary';

describe('glossary', () => {
  const index = buildTermIndex(GLOSSARY);

  test('covers the terms Lesson 1 relies on', () => {
    expect(index.lookup('Redis')?.id).toBe('redis');
    expect(index.lookup('LB')?.id).toBe('load-balancer');
    expect(index.lookup('DB')?.id).toBe('database');
  });

  test('TLS cites the current TLS 1.3 specification', () => {
    const tls = GLOSSARY.find((entry) => entry.id === 'tls');
    expect(tls?.definition).toContain('RFC 9846');
    expect(tls?.definition).not.toContain('RFC 8446');
  });
});
