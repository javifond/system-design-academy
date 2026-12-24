import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import quiz from '../quizzes/network-and-egress';

// Every price and sourced figure here was checked against its source in December 2026.

const LESSON = readFileSync(
  new URL('../../content/lessons/performance-finops/04-network-and-egress.mdx', import.meta.url),
  'utf8',
);

/** The cells after the first one, in the first table row that starts with the text after a heading. */
function row(start: string, after = ''): string[] {
  const line =
    LESSON.slice(LESSON.indexOf(after))
      .split('\n')
      .find((l) => l.startsWith(`| ${start}`)) ?? '';
  return line
    .split('|')
    .slice(2, -1)
    .map((cell) => cell.trim());
}

const usd = (amount: number, digits = 0): string =>
  `$${amount.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;

// N. Virginia, dollars for a gigabyte.
const ZONES = 0.01 + 0.01;
const NAT = 0.045;
const INTERFACE = 0.01;
const REGION = 0.02;
const INTERNET = 0.09;
const HOURS = 720;
const TB = 1_000;

describe('Performance and FinOps lesson 4: prices', () => {
  test('each crossing has its price', () => {
    expect(row('Between two zones')[0]).toMatch(/^\$0\.01 out and \$0\.01 in/);
    expect(row('Through a <Term id="nat">')[0]).toMatch(/^\$0\.045, and \$0\.045 an hour/);
    expect(row('Gateway endpoint, for S3')[0]).toMatch(/^\$0 /);
    expect(row('Interface endpoint')[0]).toMatch(/^\$0\.01, and \$0\.01 an hour in each zone/);
    expect(row('Your region to the internet')[0]).toMatch(/^\$0\.09 .* \$0\.05 above 150 TB/);
    expect(row('Amazon origin to its CDN')[0]).toMatch(/^\$0 /);
    expect(row('CDN to viewers')[0]).toMatch(/^\$0\.085 at first, falling to \$0\.02 /);
    expect(row('To another region')[0]).toMatch(/^\$0\.02, or \$0\.01 to Ohio/);
    expect(row('Through an application load balancer')[0]).toMatch(
      /\$0\.008, and \$0\.0225 an hour/,
    );
  });

  test('interface endpoints have a fixed cost and a break-even with NAT', () => {
    const fixed = 3 * 0.01 * HOURS;
    expect(LESSON).toContain(`3 × $0.01 × 720 hours = ${usd(fixed, 2)} a month`);
    expect(NAT - INTERFACE).toBeCloseTo(0.035, 6);
    expect(Math.round(fixed / (NAT - INTERFACE) / 10) * 10).toBe(620);
    expect(LESSON).toContain(`are ${usd(20 * fixed)} a month`);
    expect(120 * TB * INTERFACE).toBe(1_200);
  });

  test('one NAT gateway instead of three saves two hourly fees', () => {
    expect(Math.round(2 * NAT * HOURS)).toBe(65);
    expect(row('One NAT gateway instead')[2]).toContain('$65 a month less');
  });

  test('two of three random calls cross a zone', () => {
    expect((TB * 2 * ZONES) / 3).toBeCloseTo(13.33, 2);
    expect(LESSON).toContain('1,000 × ⅔ × $0.02 = $13.33');
  });
});

describe('Performance and FinOps lesson 4: sourced statements', () => {
  test('managed databases do not pay for their own replication between zones', () => {
    // Aurora pricing: “Data transferred between Availability Zones for DB cluster replication is free.”
    expect(LESSON).toContain('do not charge for their own replication between zones');
    expect(LESSON).toContain('Aurora does not charge for its own replication');
  });

  test.each([
    'traffic between zones was 25% lower',
    'with a probability of 67%',
    'Up to 500 ms more from producer to consumer',
    'fell by about 20% across its API gateway',
    'Android spent 105.9 ms more processor time',
    '2.86 to 1 in 0.848 ms on average, Brotli 3.08 to 1 in 1.544 ms, and gzip 2.56 to 1 in 0.872 ms',
    'only objects between 1,000 and 10,000,000 bytes',
    'The field `trafficDistribution` is stable since Kubernetes 1.33.',
    '`PreferClose` is a deprecated alias of `PreferSameZone`',
    'keeps idle connections for 60 seconds',
    'after 5 seconds by default, plus 1 second as a buffer',
    '“disconnects open TCP connections”',
  ])('%s', (statement) => {
    expect(LESSON).toContain(statement);
  });

  test('the manifest uses the current field and value', () => {
    expect(LESSON).toMatch(/^ {2}trafficDistribution: PreferSameZone$/m);
  });
});

describe('Performance and FinOps lesson 4: sums', () => {
  const RAW = 127_162;

  test.each([
    'gzip 1',
    'gzip 6',
    'Zstandard 1',
    'Zstandard 3',
    'Zstandard 19',
    'Brotli 4',
    'Brotli 6',
    'Brotli 11',
  ])('%s: share, and cost of a million answers', (format) => {
    const [bytes = '', share, time = '', cost] = row(`${format} `);
    const size = Number(bytes.replaceAll(',', ''));
    expect(share).toBe(`${((size / RAW) * 100).toFixed(1)}%`);
    const transfer = (size / 1_000) * INTERNET; // a million answers, in gigabytes
    const processor = ((parseFloat(time) * 1_000) / 3_600) * 0.04;
    expect(cost).toBe(usd(transfer + processor, 2));
  });

  test('compression: what the levels and the fields are worth', () => {
    expect(Math.round((1 - 17_518 / RAW) * 100)).toBe(86);
    expect(row('None ')[3]).toBe(usd((RAW / 1_000) * INTERNET, 2));
    expect(11.44 - 1.58).toBeCloseTo(9.86, 2);
    expect(Math.round((1 - 13_512 / 17_518) * 100)).toBe(23);
    expect(LESSON).toContain(`**${String(Math.round((4_647 / 16_895) * 100))}% of the compressed`);
    expect(30 * 12).toBe(360);
    expect(360 * 15).toBeGreaterThan(5_000);
  });

  test('handshakes for 400 million requests', () => {
    expect(Math.round((400e6 * 0.43) / 1_000 / 3_600)).toBe(48);
    expect((400e6 * 3_775) / 1e12).toBeCloseTo(1.5, 1);
  });

  test('the pool', () => {
    expect(600 * 0.04).toBe(24);
    expect((24 * 2) / 8).toBe(6);
    expect(6 * 40).toBe(240);
  });

  test.each([80, 90, 95, 99])('hit ratio of %i%%', (ratio) => {
    const misses = (100e6 * (100 - ratio)) / 100;
    const s3 = (misses / 1_000) * 0.0004;
    expect(row(`${String(ratio)}% `, '### What a CDN hit is worth')).toEqual([
      `${String(misses / 1e6)} million`,
      usd(s3, s3 < 1 ? 2 : 0),
      usd((misses / 1_000) * 0.08),
      usd(((misses * 200) / 1e6) * INTERNET),
    ]);
  });

  test('a higher hit ratio saves less at each step', () => {
    expect(4 - 0.4).toBeCloseTo(3.6, 2);
    expect(1_600 - 800).toBe(800);
    expect(400 - 80).toBe(320);
  });

  test('uneven callers', () => {
    expect(0.5 * 3).toBe(1.5);
    expect(60 * 1.5).toBe(90);
    expect(60 * 0.25 * 3).toBe(45);
  });

  test('the scenario: 120 of 140 TB leave the NAT gateways', () => {
    const rest = 320 * TB * ZONES + 60 * TB * REGION;
    const hours = 3 * HOURS * NAT;
    expect(2 * 320 * TB * 0.01).toBe(6_400);
    expect(3 * HOURS).toBe(2_160);
    expect(LESSON).toContain(usd(rest + 140 * TB * NAT + hours));
    const before = rest + 140 * TB * NAT + 100;
    const after = rest + 20 * TB * NAT + 100;
    expect([before, after]).toEqual([14_000, 8_600]);
    expect(row('NAT, data processed')).toEqual(['$6,300', '$900', '$5,400']);
    expect(row('**Internal transfer**')).toEqual([
      `**${usd(before)}**`,
      `**${usd(after)}**`,
      `**${((1 - after / before) * 100).toFixed(0)}% of the line**`,
    ]);
    expect(row('The whole bill')).toEqual([
      '$240,000',
      usd(240_000 - (before - after)),
      `${(((before - after) / 240_000) * 100).toFixed(2)}% of the bill`,
    ]);
    expect(5_400 / 900).toBe(120 / 20);
    expect((1_200 / 5_400) * 30).toBeCloseTo(6.7, 1);
  });
});

describe('Performance and FinOps lesson 4: quiz', () => {
  test('question 1: the correct option saves the most', () => {
    const saves = {
      A: ((0.09 * 300 * TB) / 200e-6 / 1_000) * 0.0004, // reads of 200 KB
      B: 100 * TB * ZONES,
      C: 0,
      D: 0.45 * 80 * TB * 0.08,
    };
    expect(saves.B).toBe(2_000);
    expect(saves.D).toBeCloseTo(2_880, 6);
    expect(Math.max(...Object.values(saves))).toBe(saves.D);
    expect(quiz.q1.options.find((option) => option.correct)?.id).toBe('D');
    expect(300 * (0.99 - 0.9)).toBeCloseTo(27, 6);
  });

  test('question 2: the extract adds up, and points to lost compression', () => {
    const october = [3_200, 340, 14_000, 6_000, 2_460];
    const november = [16_400, 1_660, 13_700, 6_000, 2_540];
    const sum = (amounts: number[]): number => amounts.reduce((a, b) => a + b, 0);
    expect([sum(october), sum(november)]).toEqual([26_000, 40_300]);
    expect(Math.round((14_300 / 26_000) * 100)).toBe(55);
    expect(3_200 / 0.08 / TB).toBe(40);
    expect(16_400 / 0.08 / TB).toBe(205);
    expect(40e9 / 2_000e6).toBe(20);
    expect(205e9 / 2_050e6).toBe(100);
    expect(3_200 * 1.025).toBeCloseTo(3_280, 6);
    expect(40 / 31).toBeCloseTo(1.3, 1);
    expect(205 / 30).toBeCloseTo(6.8, 1);
    expect((6.8 - 1.3) * 80).toBeCloseTo(440, 6);
    expect((205 - 40) * 8).toBe(1_660 - 340);
  });

  test('question 3: compression, uneven load, overlap and two zones', () => {
    const crossing = (495 * 2) / 3;
    expect(crossing).toBe(330);
    expect((crossing + 120) * TB * ZONES).toBe(9_000);
    expect(0.8 * crossing * TB * ZONES).toBeCloseTo(5_280, 6);
    expect(0.2 * crossing * TB * ZONES).toBeCloseTo(1_320, 6);
    expect(9_000 - 5_280).toBe(3_720);
    expect(55 * 1.5).toBe(82.5);
    expect(55 * 0.75).toBeCloseTo(41.25, 2);
    expect((55 * 1.5 * 4) / 6).toBe(55);
    const twoZones = crossing - 495 / 2 + 60;
    expect(twoZones).toBe(142.5);
    expect(twoZones * TB * ZONES).toBe(2_850);
    expect((55 * 12) / 8).toBe(82.5);
    expect((55 * 12) / 6).toBe(110);
    expect(30 * 24 * 60 * 0.0005).toBeCloseTo(21.6, 1);
  });

  test('the rubrics add up to 10 points', () => {
    for (const question of [quiz.q2, quiz.q3])
      expect(question.rubric.reduce((sum, item) => sum + item.points, 0)).toBe(10);
  });
});
