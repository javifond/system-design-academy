import { describe, expect, test } from 'vitest';
import { GLOSSARY } from '../../data/glossary';
import { buildTermIndex, findTerms } from '../../lib/acronyms';
import { COPY } from './copy';

describe('hash ring copy', () => {
  test('uses only acronyms that have glossary entries', () => {
    const unknown = findTerms(Object.values(COPY).join('\n'), buildTermIndex(GLOSSARY))
      .filter((hit) => !hit.entry)
      .map((hit) => hit.token);
    expect(unknown).toEqual([]);
  });
});
