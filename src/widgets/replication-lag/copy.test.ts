import { describe, expect, test } from 'vitest';
import { GLOSSARY } from '../../data/glossary';
import { buildTermIndex, findTerms } from '../../lib/acronyms';
import { COPY, NODE_LABELS } from './copy';
import { PRESETS } from './model';

describe('replication lag copy', () => {
  test('uses only acronyms that have glossary entries', () => {
    const text = [
      ...Object.values(COPY),
      ...Object.values(NODE_LABELS),
      ...PRESETS.flatMap((p) => [p.label, p.description]),
    ].join('\n');
    const unknown = findTerms(text, buildTermIndex(GLOSSARY))
      .filter((hit) => !hit.entry)
      .map((hit) => hit.token);
    expect(unknown).toEqual([]);
  });
});
