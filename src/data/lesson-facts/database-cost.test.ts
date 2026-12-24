import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import quiz from '../quizzes/database-cost';

// Every sourced figure here was checked against its source in December 2026. The measured ones come
// from PostgreSQL 18.7 in a container, with the tables that the lesson describes.

const LESSON = readFileSync(
  new URL('../../content/lessons/performance-finops/03-database-cost.mdx', import.meta.url),
  'utf8',
);

/** The first table row, from the given text on, whose first cell starts with the given start. */
function row(start: string, after = ''): string[] {
  const part = LESSON.slice(LESSON.indexOf(after));
  const line = part.split('\n').find((l) => l.startsWith(`| ${start}`)) ?? '';
  return line
    .split('|')
    .slice(1, -1)
    .map((cell) => cell.trim());
}

const usd = (amount: number): string => `$${amount.toLocaleString('en-US')}`;
const sum = (amounts: number[]): number => amounts.reduce((a, b) => a + b, 0);

const PRICE = { storage: 0.1, millionIo: 0.2, backup: 0.021 };
const PROCESSORS = 64;
const HOUR = 3_600;

describe('Performance and FinOps lesson 3: sourced figures', () => {
  test('prices of Aurora Standard and of gp3 disks', () => {
    expect(row('Storage', 'The parts of a database bill').slice(1, 3)).toEqual([
      '$0.10 a month for each GB used',
      '$0.115 for each GB allocated, $0.23 with a standby',
    ]);
    expect(row('I/O')[1]).toBe('$0.20 for a million requests');
    expect(row('I/O')[2]).toContain('12,000');
    expect(row('I/O')[2]).toContain('from 400 GB, then $0.02 a month each');
    expect(row('Backups')[1]).toContain('$0.021');
    expect(row('Backups')[2]).toContain('$0.095');
  });

  test('the next machine size costs twice as much', () => {
    expect(LESSON).toContain('$4.416 an hour');
    expect(LESSON).toContain(`$${(4.416 * 2).toFixed(3)}`);
  });

  test('deleting rows does not shrink a disk, on either service', () => {
    expect(LESSON).toMatch(/dropping a table or a partition lowers it\. Deleting rows does not/);
    expect(LESSON).toContain('at least 20% of room above what is used');
  });

  test('a removed Aurora replica saves its machine and no storage', () => {
    expect(LESSON).toContain('Removing an Aurora replica saves its machine, and nothing else.');
  });

  test('planning time and other servers are not in the statistics', () => {
    expect(LESSON).toContain('It keeps 5,000 statements by default');
    expect(LESSON).toContain('Planning is not counted unless you switch that on');
    expect(LESSON).toContain('Each server counts only its own work.');
  });
});

describe('Performance and FinOps lesson 3: sums', () => {
  test('the slowest query is not the costliest', () => {
    const totals = [90_000 / 1_000, (50_000 * 40) / 1_000, (4_000_000 * 1.5) / 1_000];
    expect(totals).toEqual([90, 2_000, 6_000]);
    expect(Math.round((90 / sum(totals)) * 100)).toBe(1);
    expect(Math.round((6_000 / sum(totals)) * 100)).toBe(74);
  });

  test('one page view, as 160 queries and as one', () => {
    const inDatabase = 160 * 7.02;
    expect(row('Time in the database')[1]).toBe(
      `160 × 7.02 ms = **${Math.round(inDatabase).toLocaleString('en-US')} ms**`,
    );
    expect(32 * 300).toBe(9_600);
    expect(9_600 - 300).toBe(9_300);
    expect(160 * 9_600).toBe(1_536_000);
    expect(5 * 9_600).toBe(48_000);
    expect(Math.round(inDatabase / 35)).toBe(32);
    expect(160 * 0.5).toBe(80);
    expect(Math.round(30 * ((inDatabase + 80) / 1_000))).toBe(36);
    expect(Math.round(30 * 0.0355)).toBe(1);
  });

  test('what six more indexes did to an insert', () => {
    expect(5.5 / 0.9).toBeGreaterThan(6);
    expect(794 / 349).toBeGreaterThan(2);
    expect(300 * PRICE.storage).toBe(30);
    expect(1_000 * PRICE.storage).toBe(100);
  });

  test('deleting against detaching a third of the table', () => {
    expect(710 + 26).toBe(736);
    expect(736 - 245).toBe(491);
  });
});

describe('Performance and FinOps lesson 3: scenario', () => {
  const io = 17_500 * PRICE.millionIo;
  const reads = [128_000, 20_800, 18_000, 12_000, 5_200];

  test('the parts add up to the line of the shared bill', () => {
    expect(20_000 * PRICE.storage).toBe(2_000);
    expect(io).toBe(3_500);
    expect(Math.round((23_800 * PRICE.backup) / 100) * 100).toBe(500);
    expect(3 * 8_000 + 2_000 + io + 500).toBe(30_000);
    expect(Math.round((io / 30_000) * 100)).toBe(12);
    expect((24_000 / 30_000) * 100).toBe(80);
  });

  test('the statistics add up, row by row and in total', () => {
    expect((16_000_000 * 8) / 1_000).toBe(reads[0]);
    expect((5_200_000 * 4) / 1_000).toBe(reads[1]);
    expect((36_000_000 * 0.5) / 1_000).toBe(reads[2]);
    expect(160 * 75).toBe(reads[3]);
    expect(sum(reads)).toBe(184_000);
    const shares = reads.map((s) => ((s / 184_000) * 100).toFixed(1));
    expect(shares).toEqual(['69.6', '11.3', '9.8', '6.5', '2.8']);
    for (const share of shares) expect(LESSON).toContain(`${share}%`);
    expect(sum(shares.map(Number))).toBeCloseTo(100, 5);
  });

  test('they agree with the processor graph', () => {
    const capacity = 2 * PROCESSORS * HOUR;
    expect(capacity).toBe(460_800);
    expect(Math.round((184_000 / capacity) * 100)).toBe(40);
    expect(16_000_000 / 100_000).toBe(160);
  });

  test('after the fix', () => {
    const query = (100_000 * 45) / 1_000;
    const after = 184_000 - 128_000 + query;
    expect(query).toBe(4_500);
    expect(after).toBe(60_500);
    expect(Math.round((after / (2 * PROCESSORS * HOUR)) * 100)).toBe(13);
    expect(PROCESSORS * HOUR).toBe(230_400);
    expect(Math.round((after / (PROCESSORS * HOUR)) * 100)).toBe(26);
    expect(160 * (8 + 0.5)).toBe(1_360);
    expect(45 + 0.5).toBe(45.5);
  });

  test('the bad day, with a limit of 70%', () => {
    expect(row('A normal Tuesday').slice(1)).toEqual(['40%', '80%', '30%']);
    for (const failure of ['A replica fails', 'The primary fails']) {
      const [, two, oneBefore, oneAfter] = row(failure);
      expect(two).toContain(`${String(2 * 40)}%`);
      expect(oneBefore).toContain(`${String(30 + 80)}%`);
      expect(oneAfter).toContain(`${String(30 + 26)}%`);
    }
    expect((30 + 26) * 1.25).toBe(70);
  });

  test('what was saved, of the line and of the bill', () => {
    expect(row('Machines', '**5. The rehearsal.**').slice(1)).toEqual([
      '$24,000',
      usd(2 * 8_000),
      '1 × $8,000',
    ]);
    expect(row('Database ', '**5. The rehearsal.**').slice(1)).toEqual([
      '$30,000',
      usd(30_000 - 8_000),
      `$8,000: ${((8_000 / 30_000) * 100).toFixed(0)}% of the line`,
    ]);
    expect(row('The whole bill').slice(1)).toEqual([
      '$240,000',
      usd(240_000 - 8_000),
      `${((8_000 / 240_000) * 100).toFixed(1)}% of the bill`,
    ]);
  });
});

describe('Performance and FinOps lesson 3: quiz', () => {
  test('question 1: the correct option removes the most work without a new bill', () => {
    const free = (9_000_000 * 2) / 1_000;
    const report = 40 * 120;
    const removed = { A: free * 0.8, B: report * 0.99, C: ((600_000 * 15) / 1_000) * 0.8 };
    expect(free).toBe(18_000);
    expect(removed).toEqual({ A: 14_400, B: 4_752, C: 7_200 });
    expect(free).toBeGreaterThan((12_000_000 * 0.5) / 1_000);
    expect(quiz.q1.options.find((option) => option.correct)?.id).toBe('A');
    expect(Math.max(...Object.values(removed))).toBe(removed.A);
  });

  test('question 2: the extract adds up, and one report explains the rise', () => {
    expect(sum([9_000, 1_200, 1_400, 250, 31_150])).toBe(43_000);
    expect(sum([9_000, 1_215, 6_900, 262, 31_623])).toBe(49_000);
    expect(Math.round((6_000 / 43_000) * 100)).toBe(14);
    expect(Math.round((5_500 / 6_000) * 100)).toBe(92);
    expect(Math.round(1_400 / PRICE.millionIo)).toBe(7_000);
    expect(Math.round(6_900 / PRICE.millionIo)).toBe(34_500);
    expect(10 * 230 + 20 * 1_610).toBe(34_500);
    expect(1_610 - 230).toBe(1_380);
    const report = 110 * 12.5;
    expect(report).toBe(1_375);
    expect(report * PRICE.millionIo).toBe(275);
    expect(275 * 20).toBe(5_500);
    expect(12.5 * PRICE.millionIo).toBe(2.5);
    expect((12.5e6 * 8) / 1e6).toBe(100);
    expect((900_000 * 20) / 1e6).toBe(18);
    expect(18 * PRICE.millionIo).toBeCloseTo(3.6, 5);
    expect(1_400 * 0.02).toBe(28);
    expect(60 * PRICE.storage).toBe(6);
    expect(1_610 / 230).toBe(7);
  });

  test('question 3: only the ideas that remove or hide reads survive the bad day', () => {
    const [primary, reads] = [35, 2 * 30];
    expect(primary + reads).toBe(95);
    expect(primary + reads / 2).toBe(65);
    expect(primary + reads * 0.4).toBe(59);
    expect(primary + 45).toBe(80);
    expect(5_000 - 1_200).toBe(3_800);
    expect(9_000 / 5_000).toBeLessThan(2);
    expect(Math.round(5_000 / 30)).toBe(167);
    expect(30 * 24 * 60 * 0.001).toBeCloseTo(43.2, 1);
  });
});
