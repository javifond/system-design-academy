import { describe, expect, test } from 'vitest';
import { buildTermIndex, findTerms } from '../lib/acronyms';
import { GLOSSARY } from './glossary';
import { MOCKS } from './mocks';

describe('mock prompts', () => {
  test('there is at least one system design and one code design prompt', () => {
    expect(MOCKS.some((m) => m.kind === 'hld')).toBe(true);
    expect(MOCKS.some((m) => m.kind === 'lld')).toBe(true);
  });

  test('visible text uses only acronyms that have glossary entries', () => {
    const index = buildTermIndex(GLOSSARY);
    for (const mock of MOCKS) {
      const text = [
        mock.title,
        mock.prompt,
        mock.scale ?? '',
        ...mock.phases.flatMap((p) => [p.name, p.guidance]),
        ...mock.rubric.map((r) => r.criterion),
        ...mock.followUps,
      ]
        .join('\n')
        .replace(/`[^`]*`/g, ' ');
      const unknown = findTerms(text, index)
        .filter((hit) => !hit.entry)
        .map((hit) => hit.token);
      expect(unknown, mock.id).toEqual([]);
    }
  });
});
