import { describe, expect, test } from 'vitest';
import { buildTermIndex, findTerms } from '../lib/acronyms';
import { GLOSSARY } from './glossary';

describe('glossary', () => {
  const index = buildTermIndex(GLOSSARY);

  test('covers the terms Lesson 1 relies on', () => {
    expect(index.lookup('Redis')?.id).toBe('redis');
    expect(index.lookup('LB')?.id).toBe('load-balancer');
    expect(index.lookup('DB')?.id).toBe('database');
  });

  test('acronyms shared by Weeks 3 and 4 are defined once, before the weeks are built in parallel', () => {
    for (const token of ['SQL', 'WAL', 'MVCC', 'AWS', 'GSI', 'UUID']) {
      expect(index.lookup(token), token).toBeDefined();
    }
  });

  test('acronyms shared by Weeks 5 and 6 are defined once, before the weeks are built in parallel', () => {
    for (const token of ['RAM', 'VM', 'FIFO', 'LRU', 'RTO', 'RPO', 'SPOF', 'DLQ']) {
      expect(index.lookup(token), token).toBeDefined();
    }
  });

  test('no tooltip or definition uses an acronym without its own entry', () => {
    // Definitions are rendered as Markdown (in glossary flashcards), where inline code is not scanned.
    const withoutCode = (text: string): string => text.replace(/`[^`]*`/g, '');
    const unknown = GLOSSARY.flatMap((entry) =>
      [entry.short, withoutCode(entry.definition)].flatMap((text) =>
        findTerms(text, index)
          .filter((hit) => !hit.entry)
          .map((hit) => `${entry.id}: ${hit.token}`),
      ),
    );
    expect(unknown).toEqual([]);
  });

  test('TLS cites the current TLS 1.3 specification', () => {
    const tls = GLOSSARY.find((entry) => entry.id === 'tls');
    expect(tls?.definition).toContain('RFC 9846');
    expect(tls?.definition).not.toContain('RFC 8446');
  });
});
