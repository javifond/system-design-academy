import { describe, expect, test } from 'vitest';
import type { GlossaryEntry } from '../data/schemas';
import { glossaryCards } from './glossary-cards';

const entry = (over: Partial<GlossaryEntry>): GlossaryEntry => ({
  id: 'dns',
  term: 'DNS',
  expansion: 'Domain Name System',
  short: 's',
  definition: 'Turns names into addresses.',
  lesson: 'dns',
  aliases: [],
  seeAlso: [],
  ...over,
});

describe('glossary cards', () => {
  test('one card per entry: the term on the front, expansion and definition on the back', () => {
    expect(glossaryCards([entry({})])).toEqual([
      {
        id: 'g-dns',
        lesson: 'dns',
        kind: 'term',
        front: 'DNS',
        back: '**Domain Name System.** Turns names into addresses.',
      },
    ]);
  });

  test('entries without an expansion show the definition alone', () => {
    const plain: GlossaryEntry = { ...entry({ id: 'retry-storm', term: 'Retry storm' }) };
    delete plain.expansion;
    const [card] = glossaryCards([plain]);
    expect(card?.back).toBe('Turns names into addresses.');
  });
});
