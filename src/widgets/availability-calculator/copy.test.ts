import { describe, expect, test } from 'vitest';
import { GLOSSARY } from '../../data/glossary';
import { buildTermIndex, findTerms } from '../../lib/acronyms';
import { COPY, EXAMPLE_PATH } from './copy';

describe('availability calculator copy', () => {
  test('uses only acronyms that have glossary entries', () => {
    const text = [...Object.values(COPY), ...EXAMPLE_PATH.map((stage) => stage.name)].join('\n');
    const unknown = findTerms(text, buildTermIndex(GLOSSARY))
      .filter((hit) => !hit.entry)
      .map((hit) => hit.token);
    expect(unknown).toEqual([]);
  });
});
