import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import quiz from '../quizzes/storage-and-transactions';

// Facts that the original Lessons 10 to 13 once had wrong, or stated in several places, pinned in
// the lesson that replaced them.

const L4 = readFileSync(
  new URL('../../content/lessons/foundations/04-storage-and-transactions.mdx', import.meta.url),
  'utf8',
);
const QUIZ = [
  quiz.q1.prompt,
  ...quiz.q1.options.flatMap((o) => [o.text, o.why]),
  quiz.q2.prompt,
  quiz.q2.modelAnswer,
  quiz.q3.prompt,
  quiz.q3.modelAnswer,
].join('\n');

const lines = (pattern: RegExp): string[] =>
  `${L4}\n${QUIZ}`.split('\n').filter((line) => pattern.test(line));

describe('Lesson 4 facts', () => {
  test('every mention of skip scan names the PostgreSQL version that added it', () => {
    const mentions = lines(/skip scan/i);
    expect(mentions.length).toBeGreaterThan(0);
    for (const line of mentions) expect(line).toMatch(/PostgreSQL 1[89]/);
  });

  test('nothing says MySQL or InnoDB uses a “B+tree”; the MySQL 8.4 docs say B-tree', () => {
    for (const line of lines(/MySQL|InnoDB/)) expect(line).not.toMatch(/B\+ ?-?tree/i);
  });

  test('size limits: InnoDB pages, DynamoDB items, MongoDB documents', () => {
    expect(L4).toMatch(/label: InnoDB default page size\n\s+value: '16 KB'/);
    expect(L4).toMatch(/DynamoDB items stop at 400 KB/);
    expect(L4).toMatch(/MongoDB documents at 16 mebibytes/);
  });

  test('N+1 queries and large OFFSETs link back to Lesson 3', () => {
    expect(L4).toMatch(/\*\*Large `OFFSET`s\*\*[^\n]*cursor pagination of Lesson 3/);
    expect(L4).toMatch(/DataLoader fixes the same shape for GraphQL \(Lesson 3\)/);
  });

  test('keyset-paging indexes match the paging order (no mixed DESC then ASC tiebreaker)', () => {
    expect(`${L4}\n${QUIZ}`).not.toMatch(/\w+_at DESC, id[),]/);
  });

  test('a shared row stops write skew only when it is updated before the check', () => {
    expect(L4).toMatch(/must be updated before the check/);
    expect(L4).toMatch(/merely locking a shared row is not enough/);
  });

  test('CAP consistency is linearizability', () => {
    expect(L4).toMatch(/consistency of CAP in Lesson 6, which means linearizability/);
  });

  test('serializable blocks beyond repeatable read only as READ ONLY DEFERRABLE', () => {
    expect(L4).toMatch(/not in extra blocking\. The exception is a `READ ONLY DEFERRABLE`/);
  });

  test('RFC 9562’s order-of-magnitude sentence is cited to section 6.11 (Sorting)', () => {
    expect(L4).toMatch(
      /title: 'RFC 9562: Universally Unique IDentifiers \(UUIDs\), sections 2\.1 and 6\.11'/,
    );
  });

  test('the production scenario is not seat booking, which is a mock interview', () => {
    const scenario = L4.split('## Production scenario')[1] ?? '';
    expect(scenario).not.toMatch(/\bseat/i);
    expect(scenario).toMatch(/oversell|stock/i);
  });
});
