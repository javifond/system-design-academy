import { describe, expect, test } from 'vitest';
import { GLOSSARY } from '../../data/glossary';
import { buildTermIndex, findTerms } from '../../lib/acronyms';
import { COPY } from './copy';
import { PRESETS } from './model';

describe('queue backlog copy', () => {
  test('uses only acronyms that have glossary entries', () => {
    const text = [...Object.values(COPY), ...PRESETS.flatMap((p) => [p.label, p.description])].join(
      '\n',
    );
    const unknown = findTerms(text, buildTermIndex(GLOSSARY))
      .filter((hit) => !hit.entry)
      .map((hit) => hit.token);
    expect(unknown).toEqual([]);
  });

  test('scopes one consumer per partition to consumer groups and names the share-group exception', () => {
    expect(COPY.assumption).toMatch(/consumer group/);
    expect(COPY.assumption).toMatch(/share groups/);
    expect(COPY.assumption).toMatch(/Kafka 4\.2/);
    expect(COPY.assumption).toMatch(/spread evenly/);
    expect(COPY.waitNote).toMatch(/Little’s law/);
  });
});
