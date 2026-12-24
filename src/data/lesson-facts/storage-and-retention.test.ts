import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import quiz from '../quizzes/storage-and-retention';

// Every price and sourced figure here was checked against its source in December 2026.

const LESSON = readFileSync(
  new URL('../../content/lessons/performance-finops/06-storage-and-retention.mdx', import.meta.url),
  'utf8',
);

/** The first table row, from the given text on, whose first cell starts with the given start. */
function row(start: string, after = ''): string[] {
  const from = LESSON.indexOf(after);
  expect(from, `"${after}" is in the lesson`).toBeGreaterThanOrEqual(0);
  const line = LESSON.slice(from)
    .split('\n')
    .find((l) => l.startsWith(`| ${start}`));
  return (line ?? '')
    .split('|')
    .slice(1, -1)
    .map((cell) => cell.trim());
}

const usd = (amount: number, digits = 0): string =>
  `${amount < 0 ? '−' : ''}$${Math.abs(amount).toLocaleString('en-US', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })}`;

/** S3 Standard, US East (N. Virginia): 50 TB at $0.023, the next 450 TB at $0.022, the rest $0.021. */
const standard = (tb: number): number =>
  Math.min(tb, 50) * 23 + Math.min(Math.max(tb - 50, 0), 450) * 22 + Math.max(tb - 500, 0) * 21;

const INSTANT = { keep: 0.004, move: 0.02 / 1000, readGb: 0.03, get: 0.01 / 1000 };
const STANDARD_GET = 0.0004 / 1000;
const BILL = 240_000;

/** As printed in the lesson. */
function paybackMonths(objectKb: number, readsAMonth = 0): number {
  const gb = objectKb / 1e6;
  const billedGb = Math.max(objectKb, 128) / 1e6;
  const saved = gb * 0.022 - billedGb * 0.004;
  const reading = readsAMonth * (gb * 0.03 + (0.01 - 0.0004) / 1000);
  const net = saved - reading;
  return net > 0 ? 0.02 / 1000 / net : Infinity;
}

const logLine = (callsAMonth: number, bytes: number, share = 1): number =>
  ((callsAMonth * share * bytes) / 1e9) * 0.5;
const metrics = (series: number): number =>
  Math.min(series, 10_000) * 0.3 + Math.max(series - 10_000, 0) * 0.1;

describe('Performance and FinOps lesson 6: prices and rules', () => {
  test.each([
    ['Standard ', '$0.023, falling to $0.021', '–', 'No fee', 'None', 'None'],
    [
      'Intelligent-Tiering',
      'As Standard, then $0.0125 and $0.004',
      '$0.01',
      'No fee',
      'None',
      'None',
    ],
    ['Standard-Infrequent Access', '$0.0125', '$0.01', '$0.01', '30 days', '128 KB'],
    ['Glacier Instant Retrieval', '$0.004', '$0.02', '$0.03', '90 days', '128 KB'],
    [
      'Glacier Flexible Retrieval',
      '$0.0036',
      '$0.03',
      '$0.01, or nothing in bulk',
      '90 days',
      'Adds 40 KB to each',
    ],
    ['Glacier Deep Archive', '$0.00099', '$0.05', '$0.02', '180 days', 'Adds 40 KB to each'],
  ])('the price list of %s', (name, ...cells) => {
    expect(row(name, 'S3 storage classes as price lists').slice(1)).toEqual(cells);
  });

  test('the 128 KB default dates from September 2024, and old rules keep their behaviour', () => {
    expect(LESSON).toContain('Since September 2024 it leaves objects below 128 KB where they are');
    expect(LESSON).toContain('keep their old behaviour until somebody edits them');
  });

  test('the traps of the price table', () => {
    expect((0.022 * 14) / 30).toBeCloseTo(0.01, 3);
    expect(3 * INSTANT.keep).toBeCloseTo(0.012, 6);
    expect(128 / 20).toBe(6.4);
    expect(INSTANT.readGb / INSTANT.keep).toBeCloseTo(7.5, 6);
    expect(INSTANT.get / STANDARD_GET).toBeCloseTo(25, 6);
  });

  test('disks: most are billed by size, and two newer types by what they hold', () => {
    expect(LESSON).toContain('a 500 GB `gp3` disk in <Term id="ebs">EBS</Term> costs $40 a month');
    expect(500 * 0.08).toBe(40);
    expect(LESSON).toContain(
      'The newer `gp3a` and `io2a` types charge for the data that is stored',
    );
  });

  test('Canva: the figures of its report, and the payback that follows', () => {
    expect(LESSON).toContain('more than 230,000 TB in S3, in over 300 billion objects');
    expect(300e9 * INSTANT.move).toBeCloseTo(6e6, 0);
    expect(80e9 * INSTANT.move).toBeCloseTo(1.6e6, 0);
    expect(1.6e6 / 300_000).toBeCloseTo(5.3, 1);
    // Its limit of 400 KB: from Infrequent Access at $0.0125, that pays back within six months.
    const months = INSTANT.move / (0.0004 * (0.0125 - INSTANT.keep));
    expect(months).toBeGreaterThan(5.5);
    expect(months).toBeLessThan(6);
  });
});

describe('Performance and FinOps lesson 6: the sums', () => {
  test.each([
    ['500 MB', 500_000, '2,000', '$0.04', '$18.00', '**Under 2 hours**', '$30'],
    ['1 MB', 1_000, '1 million', '$20', '$18.00', '**1.1 months**', '$40'],
    ['200 KB', 200, '5 million', '$100', '$18.00', '**5.6 months**', '$78'],
    ['128 KB', 128, '7.8 million', '$156', '$18.00', '**8.7 months**', '$105'],
    ['20 KB', 20, '50 million', '$1,000', '−$3.60', '**Never**', '–'],
  ])('1 TB in objects of %s', (name, kb, count, fee, saved, payback, reading) => {
    expect(row(name).slice(1)).toEqual([count, fee, saved, payback, reading]);
    const objects = 1e9 / kb;
    expect(usd(objects * INSTANT.move, kb === 500_000 ? 2 : 0)).toBe(fee);
    const billedGb = (Math.max(kb, 128) * objects) / 1e6;
    expect(usd(22 - billedGb * INSTANT.keep, 2)).toBe(saved);
    if (kb < 128) {
      expect(paybackMonths(kb)).toBe(Infinity);
      return;
    }
    expect(usd(30 + objects * (INSTANT.get - STANDARD_GET))).toBe(reading);
    if (kb === 500_000) {
      expect(paybackMonths(kb) * 30 * 24).toBeLessThan(2);
      return;
    }
    expect(payback).toBe(`**${paybackMonths(kb).toFixed(1)} months**`);
  });

  test('the comments beside the payback function', () => {
    expect(LESSON).toContain('paybackMonths(200); // 5.6');
    expect(paybackMonths(200)).toBeCloseTo(5.6, 1);
    expect(LESSON).toContain('paybackMonths(200, 0.1); // 9.8');
    expect(paybackMonths(200, 0.1)).toBeCloseTo(9.8, 1);
    expect(paybackMonths(200, 0.25)).toBe(Infinity);
    // “more than about once in four months”
    expect(paybackMonths(200, 1 / 4.5)).toBeLessThan(Infinity);
    expect(paybackMonths(200, 1 / 4)).toBe(Infinity);
  });

  test('watching objects in Intelligent-Tiering', () => {
    expect((800_000 / 1000) * 0.0025).toBe(2);
    expect((500e6 / 1000) * 0.0025).toBe(1_250);
    expect(100_000 * (0.022 - 0.004)).toBeCloseTo(1_800, 6);
  });

  test('an average can hide two groups', () => {
    const previews = 90e6 * 0.01;
    const films = 10_000 * 9_000;
    expect((previews + films) / (90e6 + 10_000)).toBeCloseTo(1, 1);
  });

  test('1 TB of logs: taking in, storing, searching', () => {
    expect(row('Taking it in')[2]).toBe(usd(1_000 * 0.5));
    expect(row('Storing it')[2]).toBe(usd(1_000 * 0.2 * 0.03));
    expect(row('Searching it once')[2]).toBe(usd(1_000 * 0.005));
    expect((3 - 1) * 200 * 0.03).toBeCloseTo(12, 6);
  });

  test('the comments beside the telemetry functions, and the sum in the pull request', () => {
    expect(logLine(250e6, 400)).toBe(50);
    expect(logLine(250e6, 36_000)).toBe(4_500);
    expect(logLine(250e6, 36_000, 0.01)).toBe(45);
    expect(metrics(4 * 3)).toBeCloseTo(3.6, 6);
    expect(metrics(4 * 3 * 3_000)).toBe(5_600);
    expect(LESSON).toContain('250,000,000 × 400 ÷ 1e9 = 100 GB × $0.50 = $50 a month');
  });
});

describe('Performance and FinOps lesson 6: the scenario', () => {
  test('object storage before and after, with the price steps', () => {
    expect(400 + 350 + 150 + 100).toBe(1_000);
    expect(standard(1_000)).toBe(21_550);
    expect(standard(1_000) + 1_450).toBe(23_000);
    expect(standard(1_000 - 140 - 400)).toBe(1_150 + 9_020);
    expect(standard(460) + 400 * 4 + 1_450).toBe(13_220);
    expect(LESSON).toMatch(/total {2,}\$23,000 {2,}\$13,220/);
  });

  test('what deleting and moving bring, and what the move costs', () => {
    const deleting = standard(1_000) - standard(860);
    const moving = standard(860) - standard(460) - 400 * 4;
    expect(LESSON).toContain(
      `Deleting brings ${usd(deleting)} of this, and moving ${usd(moving)}.`,
    );
    expect(deleting + moving).toBe(9_780);
    const fee = 800_000 * INSTANT.move;
    expect(fee).toBeCloseTo(16, 6);
    expect(400e6 / 800_000).toBe(500); // MB for each file
    expect((fee / moving) * 30 * 24).toBeLessThan(2);
    expect(((fee + 1_800) / 9_780) * 30).toBeCloseTo(5.6, 1);
    expect(300 * 0.5 * INSTANT.readGb).toBeCloseTo(4.5, 6);
    expect(400_000 * INSTANT.readGb).toBe(12_000);
    expect(0.5 * 3 * INSTANT.keep).toBeLessThan(0.01);
  });

  test.each([
    ['None ', 0, '$1,800', '5.6 months'],
    ['10%', 0.1, '$1,020', '9.8 months'],
    ['25%', 0.25, '−$150', 'Never'],
  ])('the pupils’ work, if %s of the files are read each month', (name, share, saved, payback) => {
    expect(row(name, 'Files read again each month').slice(1)).toEqual([saved, payback]);
    const files = 500e6;
    expect(files * INSTANT.move).toBeCloseTo(10_000, 6);
    const reading = share * (100_000 * INSTANT.readGb + files * (INSTANT.get - STANDARD_GET));
    const net = 1_800 - reading;
    expect(usd(Math.round(net))).toBe(saved);
    if (net > 0) expect(`${(10_000 / net).toFixed(1)} months`).toBe(payback);
  });

  test('deleting half of the pupils’ work, and watching it for a month', () => {
    expect(50 * 22).toBe(1_100);
    expect((500e6 / 1e6) * 0.1).toBe(50);
  });

  test('telemetry: two groups of records are 10 of the 26 TB', () => {
    expect(26 * 500 + 5_000 + 2_000).toBe(20_000);
    expect((250e6 * 36_000) / 1e12).toBe(9);
    const checks = (600 / 5) * 30 * 24 * 3600;
    expect(Math.round(checks / 1e6)).toBe(311);
    expect((checks * 3_200) / 1e12).toBeCloseTo(1, 1);
    expect((9 + 1) * 500).toBe(5_000);
  });

  test('shares of the lines and of the whole bill', () => {
    const percent = (part: number, whole: number): string => ((part / whole) * 100).toFixed(1);
    const table = '| Share of the $240,000';
    expect(row('Object storage', table).slice(1)).toEqual([
      '$23,000',
      '$13,220',
      `$9,780: ${percent(9_780, 23_000)}% of the line`,
      `${percent(9_780, BILL)}%`,
    ]);
    expect(row('Telemetry', table).slice(1)).toEqual([
      '$20,000',
      '$15,000',
      '$5,000: 25% of the line',
      `${percent(5_000, BILL)}%`,
    ]);
    expect(row('Together', table).slice(1)).toEqual([
      '$43,000',
      '$28,220',
      '$14,780: 34% of both lines',
      `${percent(14_780, BILL)}%`,
    ]);
    expect(Math.round((14_780 / 43_000) * 100)).toBe(34);
  });

  test('the lifecycle configuration is valid JSON with the documented fields', () => {
    const json = /```json\n([\s\S]*?)```/.exec(LESSON)?.[1] ?? '';
    const { Rules: rules } = JSON.parse(json) as { Rules: Record<string, unknown>[] };
    const documented = [
      'Expiration',
      'ID',
      'Filter',
      'Status',
      'Transitions',
      'NoncurrentVersionTransitions',
      'NoncurrentVersionExpiration',
      'AbortIncompleteMultipartUpload',
    ];
    expect(rules).toHaveLength(4);
    for (const rule of rules) {
      expect(documented).toEqual(expect.arrayContaining(Object.keys(rule)));
      expect(rule.Status).toBe('Enabled');
    }
    expect(rules[0]?.Transitions).toEqual([{ Days: 1, StorageClass: 'GLACIER_IR' }]);
    // Old versions are deleted only where an owner agreed: never among the pupils’ work.
    const expiring = rules.filter((rule) => 'NoncurrentVersionExpiration' in rule);
    expect(expiring.map((rule) => rule.Filter)).toEqual([
      { Prefix: 'originals/' },
      { Prefix: 'encoded/' },
    ]);
    for (const rule of expiring) {
      expect(rule.NoncurrentVersionExpiration).toEqual({ NoncurrentDays: 30 });
    }
  });
});

describe('Performance and FinOps lesson 6: the quiz', () => {
  test('question 1: the correct option saves most in the first year', () => {
    const saves = {
      A: 60_000 * 0.018 * 12 - 400e6 * INSTANT.move,
      B: (40_000 * 0.018 - 20_000 * INSTANT.readGb) * 12,
      C: 30_000 * 0.022 * 12,
      D: ((50_000 * 0.022 * 14) / 30 - 50_000 * 3 * INSTANT.keep) * (30 / 14) * 12,
    };
    expect(saves.A).toBeCloseTo(4_960, 6);
    expect(8_000 / 1_080).toBeCloseTo(7.4, 1);
    expect(saves.B).toBeCloseTo(1_440, 6);
    expect(saves.C).toBeCloseTo(7_920, 6);
    expect(saves.D / 12).toBeCloseTo(-185.7, 1);
    expect(quiz.q1.options.find((option) => option.correct)?.id).toBe('C');
    expect(Math.max(...Object.values(saves))).toBe(saves.C);
    expect(60e9 / 150).toBe(400e6);
  });

  test('question 2: the extract adds up, and the moves explain it', () => {
    const october = [14_200, 6_100, 3_614, 324, 2_762];
    const november = [14_350, 6_100, 819, 21_938, 2_793];
    const sum = (amounts: number[]): number => amounts.reduce((a, b) => a + b, 0);
    expect(sum(october)).toBe(27_000);
    expect(sum(november)).toBe(46_000);
    expect(Math.round((19_000 / 27_000) * 100)).toBe(70);
    expect(standard(60e6 * 18 * 150e-9)).toBeCloseTo(3_614, 6);
    expect(standard(9) + 153 * 4).toBe(819);
    expect(Math.round((1 - 819 / 3_614) * 100)).toBe(77);
    const uploads = 60e6 * (0.005 / 1000);
    expect(Math.round(uploads + 60e6 * STANDARD_GET)).toBe(324);
    const oldReads = 1e6 * INSTANT.get + 150 * INSTANT.readGb;
    const moves = 1_080e6 * INSTANT.move;
    expect(moves).toBeCloseTo(21_600, 6);
    expect(Math.round(uploads + 59e6 * STANDARD_GET + oldReads + moves)).toBe(21_938);
    expect(21_938 - 324 + 819 - 3_614 + 150 + 31).toBe(19_000);
  });

  test('question 2: what stays, and what undoing would cost', () => {
    const before = 3_614 + 324;
    const after = 819 + 338 + 60e6 * INSTANT.move;
    expect(before - after).toBeCloseTo(1_581, 6);
    expect(((before - after) / before) * 100).toBeCloseTo(40, 0);
    expect((1_020e6 * INSTANT.move) / (before - after)).toBeCloseTo(12.9, 1);
    const undo = 1_020e6 * (0.005 / 1000) + 153_000 * INSTANT.readGb + 153_000 * 2 * INSTANT.keep;
    expect(undo).toBeCloseTo(10_914, 0);
    const savedByPhoto = 0.00015 * 0.018;
    expect(17 * savedByPhoto).toBeCloseTo(0.000046, 6);
    expect(INSTANT.move / savedByPhoto).toBeCloseTo(7.4, 1);
  });

  test('question 3: savings, overlap and the target', () => {
    expect(standard(500)).toBe(11_050);
    const deep = 460 + 480_000 * 0.00099;
    const instant = 460 + 480_000 * INSTANT.keep;
    expect(Math.round(deep)).toBe(935);
    expect(Math.round(11_050 - deep)).toBe(10_115);
    expect(11_050 - instant).toBe(8_670);
    expect(Math.round(instant - deep)).toBe(1_445);
    expect(96e6 * (0.05 / 1000)).toBeCloseTo(4_800, 6);
    expect(96e6 * INSTANT.move).toBeCloseTo(1_920, 6);
    expect((1_920 / 8_670) * 30).toBeCloseTo(6.6, 1);
    expect(standard(200)).toBe(4_450);
    expect(11_050 - standard(200)).toBe(6_600);
    expect(300_000 * INSTANT.keep).toBe(1_200);
    expect(2_400 / 60_000).toBe(0.04);
    expect(2_400 * 0.005 * INSTANT.readGb).toBeCloseTo(0.36, 6);
    expect(60e6 * INSTANT.move).toBeCloseTo(1_200, 6);
    expect(300 * 18).toBe(5_400);
    expect(300_000 * INSTANT.keep * 3).toBe(3_600);
  });

  test.each([quiz.q2, quiz.q3])('the rubric adds up to 10 points', ({ rubric }) => {
    expect(rubric.reduce((sum, item) => sum + item.points, 0)).toBe(10);
  });
});
