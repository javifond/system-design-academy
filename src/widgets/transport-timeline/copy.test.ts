import { describe, expect, test } from 'vitest';
import { GLOSSARY } from '../../data/glossary';
import { buildTermIndex, findTerms } from '../../lib/acronyms';
import { COPY, LANES, PRESETS } from './copy';

describe('transport timeline copy', () => {
  test('uses only acronyms that have glossary entries', () => {
    const text = [
      ...Object.values(COPY),
      ...PRESETS.flatMap((p) => [p.label, p.description]),
      ...Object.values(LANES).flatMap((lane) => [lane.name, lane.note]),
    ].join('\n');
    const unknown = findTerms(text, buildTermIndex(GLOSSARY))
      .filter((hit) => !hit.entry)
      .map((hit) => hit.token);
    expect(unknown).toEqual([]);
  });
});
