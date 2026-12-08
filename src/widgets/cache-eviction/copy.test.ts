import { describe, expect, test } from 'vitest';
import { GLOSSARY } from '../../data/glossary';
import { buildTermIndex, findTerms } from '../../lib/acronyms';
import { PRESETS } from './model';
import { COPY, POLICY_NAMES, PRESET_TEXT } from './copy';

describe('cache eviction copy', () => {
  test('uses only acronyms that have glossary entries', () => {
    const text = [
      ...Object.values(COPY),
      ...Object.values(POLICY_NAMES),
      ...Object.values(PRESET_TEXT),
    ].join('\n');
    const unknown = findTerms(text, buildTermIndex(GLOSSARY))
      .filter((hit) => !hit.entry)
      .map((hit) => hit.token);
    expect(unknown).toEqual([]);
  });

  test('says which LFU it models: counts since insertion, ties to the least recently used', () => {
    expect(COPY.assumption).toMatch(/textbook LFU/);
    expect(COPY.assumption).toMatch(/since it was inserted/);
    expect(COPY.assumption).toMatch(/least recently used/);
    expect(COPY.assumption).toMatch(/Redis/);
  });

  test('every preset has a description', () => {
    for (const preset of PRESETS) expect(PRESET_TEXT[preset.id]).toMatch(/\w/);
  });
});
