import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import l10Cards from './flashcards/topics/relational-model-indexes';
import l11Cards from './flashcards/topics/acid-isolation-levels';
import l12Cards from './flashcards/topics/document-wide-column-key-value';
import l13Cards from './flashcards/topics/choosing-a-database';
import l10Quiz from '../../archive/lessons-26/quizzes/relational-model-indexes';
import l11Quiz from '../../archive/lessons-26/quizzes/acid-isolation-levels';
import l12Quiz from '../../archive/lessons-26/quizzes/document-wide-column-key-value';
import l13Quiz from '../../archive/lessons-26/quizzes/choosing-a-database';
import type { Flashcard, Quiz } from './schemas';

const read = (file: string): string =>
  readFileSync(new URL(`../../archive/lessons-26/lessons/${file}`, import.meta.url), 'utf8');

const L10 = read('10-relational-model-indexes.mdx');
const L11 = read('11-acid-isolation-levels.mdx');
const L12 = read('12-document-wide-column-key-value.mdx');
const L13 = read('13-choosing-a-database.mdx');

const quizText = (quiz: Quiz): string =>
  [
    quiz.q1.prompt,
    ...quiz.q1.options.flatMap((o) => [o.text, o.why]),
    quiz.q2.prompt,
    quiz.q2.modelAnswer,
    quiz.q3.prompt,
    quiz.q3.modelAnswer,
  ].join('\n');
const cardText = (cards: Flashcard[]): string =>
  cards.map((c) => `${c.front}\n${c.back}`).join('\n');

/** Everything a Week 3 learner reads, by where it lives. */
const WEEK_3: Record<string, string> = {
  L10,
  L11,
  L12,
  L13,
  'L10 quiz': quizText(l10Quiz),
  'L11 quiz': quizText(l11Quiz),
  'L12 quiz': quizText(l12Quiz),
  'L13 quiz': quizText(l13Quiz),
  'L10 cards': cardText(l10Cards),
  'L11 cards': cardText(l11Cards),
  'L12 cards': cardText(l12Cards),
  'L13 cards': cardText(l13Cards),
};

const lines = (pattern: RegExp): [where: string, line: string][] =>
  Object.entries(WEEK_3).flatMap(([where, text]) =>
    text
      .split('\n')
      .filter((line) => pattern.test(line))
      .map((line): [string, string] => [where, line]),
  );
const paragraph = (text: string, pattern: RegExp): string =>
  text.split(/\n\s*\n/).find((p) => pattern.test(p)) ?? '';

describe('version-dated claims name their version (Review Focus 3)', () => {
  test('every mention of skip scan names the PostgreSQL version that added it', () => {
    const mentions = lines(/skip scan/i);
    expect(mentions.length).toBeGreaterThan(0);
    for (const [where, line] of mentions) expect(line, where).toMatch(/PostgreSQL 1[89]/);
  });

  test('nothing says MySQL or InnoDB uses a “B+tree”; the MySQL 8.4 docs say B-tree', () => {
    for (const [where, line] of lines(/MySQL|InnoDB/))
      expect(line, where).not.toMatch(/B\+ ?-?tree/i);
    expect(L13).toMatch(/InnoDB[^\n]*B-tree|B-tree[^\n]*InnoDB/);
  });
});

describe('facts that appear in more than one Week 3 place agree (Review Focus 4)', () => {
  test('InnoDB pages are 16 KB wherever a page size is given', () => {
    for (const text of [L10, L13]) expect(text).toMatch(/16 ?KB/);
    for (const [where, line] of lines(/InnoDB/)) {
      // The first size given after each mention of InnoDB, within the same sentence.
      for (const [, size] of line.matchAll(/InnoDB[^.]*?(\d+) ?KB/g)) {
        if (/page/i.test(line)) expect(size, `${where}: ${line}`).toBe('16');
      }
    }
  });

  test('DynamoDB items are at most 400 KB wherever an item size is given', () => {
    expect(L12).toMatch(/400 KB/);
    for (const [where, line] of lines(/DynamoDB/)) {
      if (!/item/i.test(line)) continue;
      for (const [, size] of line.matchAll(/DynamoDB[^.]*?(\d+) ?KB/g))
        expect(size, `${where}: ${line}`).toBe('400');
    }
  });

  test('MongoDB documents are at most 16 MB wherever a document size is given', () => {
    expect(L12).toMatch(/16 (MB|mebibytes)/);
    for (const [where, line] of lines(/MongoDB/)) {
      if (!/document/i.test(line)) continue;
      for (const [, size] of line.matchAll(/MongoDB[^.]*?(\d+) ?(?:MB|MiB|mebibytes)/g)) {
        expect(size, `${where}: ${line}`).toBe('16');
      }
    }
  });

  test('N+1 queries link back to Lesson 7’s DataLoader', () => {
    const p = paragraph(L10, /\*\*N\+1 queries\.\*\*/);
    expect(p).toMatch(/Lesson 7/);
    expect(p).toMatch(/DataLoader/);
  });

  test('the cost of a large OFFSET links back to Lesson 6’s cursor pagination', () => {
    const p = paragraph(L10, /\*\*Large `OFFSET`s\.\*\*/);
    expect(p).toMatch(/Lesson 6/);
    expect(p).toMatch(/cursor/);
  });
});

describe('Lesson 11 stays apart from the seat-booking mock', () => {
  test('the L11 production scenario is not seat booking', () => {
    const scenario = L11.split('## Production scenario')[1] ?? '';
    expect(scenario).not.toMatch(/\bseat/i);
    expect(scenario).toMatch(/stock|oversold/i);
  });
});
