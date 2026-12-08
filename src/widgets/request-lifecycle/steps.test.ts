import { describe, expect, test } from 'vitest';
import { GLOSSARY } from '../../data/glossary';
import { buildTermIndex, findTerms } from '../../lib/acronyms';
import { STEPS } from './steps';

describe('request lifecycle copy', () => {
  test('uses only acronyms that have glossary entries', () => {
    const index = buildTermIndex(GLOSSARY);
    const text = Object.values(STEPS)
      .flatMap((step) => [step.label, step.title, step.happens, step.breaks])
      .join('\n');
    const unknown = findTerms(text, index)
      .filter((hit) => !hit.entry)
      .map((hit) => hit.token);
    expect(unknown).toEqual([]);
  });
});
