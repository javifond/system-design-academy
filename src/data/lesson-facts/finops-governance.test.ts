import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import quiz from '../quizzes/finops-governance';

// Every sourced figure here was checked against its source in December 2026.

const LESSON = readFileSync(
  new URL('../../content/lessons/performance-finops/08-finops-governance.mdx', import.meta.url),
  'utf8',
);
const SCENARIO = LESSON.slice(LESSON.indexOf('## Production scenario'));

/** The cells of the first table row, from the given text on, whose first cell starts with it. */
function row(start: string, text = LESSON): string[] {
  const line = text.split('\n').find((l) => l.startsWith(`| ${start}`)) ?? '';
  return line
    .split('|')
    .slice(1, -1)
    .map((cell) => cell.trim());
}

const usd = (amount: number): string => `$${Math.round(amount).toLocaleString('en-US')}`;
const dollars = (cell = ''): number => Number(cell.replace(/[^0-9.]/g, ''));
const sum = (amounts: number[]): number => amounts.reduce((a, b) => a + b, 0);

const BILL = 240_000;

// Amazon’s price list of December 2026: S3 Standard in US West (Oregon), and transfer to it.
const storage = (gb: number): number =>
  Math.min(gb, 50_000) * 0.023 + Math.max(gb - 50_000, 0) * 0.022;
const transfer = (gb: number): number => gb * 0.02;
const copies = (runs: number) => ({
  sent: transfer(2_000 * runs),
  kept: storage((2_000 * runs * 7) / 30),
});
const total = (runs: number): number => copies(runs).sent + copies(runs).kept;

describe('Performance and FinOps lesson 8: sourced figures', () => {
  test('tags: activation, backfill of 12 months, and no invented history', () => {
    expect(LESSON).toMatch(/from the first day of any of the previous 12 months/);
    expect(LESSON).toContain('`CostCenter` and `costcenter` are two different tags');
    expect(LESSON).toContain('Everything before June stays without a tag');
  });

  test('how late the billing tools of Amazon are', () => {
    expect(row('Anomaly detection', LESSON.slice(LESSON.indexOf('Who tells you')))[2]).toMatch(
      /^Up to 24 hours. A new service needs 10 days of history/,
    );
    expect(row('Budget ')[2]).toMatch(/up to three times a day, typically 8 to 12 hours apart/);
    expect(LESSON).toContain('budgets for AI services update within minutes');
  });

  test('what an estimate assumes, from the documentation of Infracost', () => {
    expect(LESSON).toContain('730 hours <Cite id="infracost-usage" />');
    expect(LESSON).toContain('Its default values aim at $5 a month for each');
    expect(LESSON).toContain('The desired number, or else the minimum, or else one');
  });

  test('the names of 2026, and the versions of FOCUS', () => {
    expect(LESSON).toContain('“Workload Optimization” is now **Usage Optimization**');
    expect(LESSON).toContain('“Policy & Governance” is now **Governance, Policy & Risk**');
    expect(LESSON).toContain('Version 1.5 is published');
    expect(LESSON).toContain('an export in version 1.2');
  });

  test('chargeback is not presented as the more mature form', () => {
    expect(LESSON).toContain(
      '“Neither type of reporting should be considered more mature than the other.”',
    );
  });
});

describe('Performance and FinOps lesson 8: sums', () => {
  test('the shared cluster is split by requests, with the idle part apart', () => {
    const shares = { progress: 40, reports: 25, feedback: 16, lessons: 11, accounts: 8 };
    expect(sum(Object.values(shares))).toBe(100);
    for (const [service, percent] of Object.entries(shares)) {
      expect(row(`\`${service}\``)).toEqual([
        `\`${service}\``,
        `${String(percent)}%`,
        usd(44_000 * (percent / 100)),
        usd(50_000 * (percent / 100)),
      ]);
    }
    expect(dollars(row('Idle, and system')[2])).toBe(6_000);
    // Lesson 5: `lessons` and `progress` hold 32 of 72 nodes, after `progress` gave back $6,000.
    expect(((20_000 - 6_000 + 5_500) / 44_000) * 72).toBeCloseTo(32, 0);
  });

  test('the bill of November with owners adds up, by line and by team', () => {
    const lines: [string, number][] = [
      ['Services on Kubernetes', 50_000],
      ['Video encoding', 18_000],
      ['Database ', 30_000],
      ['Video delivery', 38_000],
      ['Internal transfer', 14_000],
      ['Object storage', 23_000],
      ['Telemetry', 20_000],
      ['AI feedback', 24_000],
      ['Test environments', 15_000],
      ['Support and other', 8_000],
    ];
    const table = LESSON.slice(LESSON.indexOf('Who owns the $240,000'));
    const rows = lines.map(([name]) => row(name, table).slice(2).map(dollars));
    expect(rows.map(sum)).toEqual(lines.map(([, amount]) => amount));
    const teams = [0, 1, 2, 3, 4].map((team) => sum(rows.map((cells) => cells[team] ?? 0)));
    expect(row('**Total**', table).slice(2).map(dollars)).toEqual(teams);
    expect(sum(teams)).toBe(BILL);
    expect(Math.round(((teams[0] ?? 0) / BILL) * 100)).toBe(40);
    // NAT: the encoder sends 120 of the 140 TB (Lesson 4).
    expect(120_000 * 0.045).toBe(5_400);
    // `progress` and `reports` belong to one team.
    expect(17_600 + 11_000).toBe(28_600);
  });

  test('slow growth, and the cost of noticing late', () => {
    expect(Math.round((1.02 ** 12 - 1) * 100)).toBe(27);
    expect(LESSON).toContain(`costs ${usd(700 * 24)} in the day before`);
  });

  test('the design paragraph', () => {
    const each = (1_500 * 2 + 200 * 10) / 1e6;
    expect(each).toBeCloseTo(0.005, 6);
    expect(1.2e6 * 4).toBe(4.8e6);
    expect(4.8e6 * each).toBeCloseTo(24_000, 4);
    expect(LESSON).toContain('or **$24,000 a month**');
  });

  test('the script gives the numbers in its comments', () => {
    expect(total(30)).toBeCloseTo(1_522, 6);
    expect(total(360)).toBeCloseTo(18_146, 6);
    expect(LESSON).toContain('runs: 30, keepDays: 7 }); // 1522');
    expect(LESSON).toContain('runs: 360, keepDays: 7 }); // 18146');
    expect(LESSON).toContain('Math.round(after - before); // 16624');
  });

  test('March: four copies a day instead of one', () => {
    const table = SCENARIO.slice(SCENARIO.indexOf('Every six hours'));
    const more = total(120) - total(30);
    expect(row('Transfer, at', table).slice(1)).toEqual(['$1,200', '$4,800', '$3,600']);
    expect(row('Storage', table).slice(1)).toEqual([
      usd(copies(30).kept),
      usd(copies(120).kept),
      usd(copies(120).kept - copies(30).kept),
    ]);
    expect(dollars(row('**Total**', table)[3])).toBeCloseTo(more, 6);
    expect(more / 30).toBeCloseTo(152, 6);
    expect(LESSON).toContain('That is $152 a day');
  });

  test('March: 32 days until the invoice, for about $4,800', () => {
    expect((Date.UTC(2026, 3, 3) - Date.UTC(2026, 2, 2)) / 86_400_000).toBe(32);
    // Three extra copies on each of 32 days, and storage that fills up during the first week.
    let cost = 0;
    for (let day = 1; day <= 32; day += 1) {
      const full = Math.min(day, 7);
      cost += transfer(6_000) + (storage((14 + 6 * full) * 1_000) - storage(14_000)) / 30;
    }
    expect(cost).toBeGreaterThan(4_750);
    expect(cost).toBeLessThan(4_850);
  });

  test('December: the comment in the pull request', () => {
    const block = SCENARIO.slice(SCENARIO.indexOf('```text'));
    expect(block).toMatch(/at \$0\.02 a GB\s+\$1,200\s+\$14,400/);
    expect(block).toMatch(/at \$0\.023, then \$0\.022\s+\$322\s+\$3,746/);
    expect(block).toMatch(/total a month\s+\$1,522\s+\$18,146/);
    expect(block).toMatch(/Cost estimate: \+\$16,624 a month/);
    expect((16_624 / BILL) * 100).toBeCloseTo(6.9, 1);
    expect((14_400 - 1_200) / 14_000).toBeGreaterThan(0.9);
  });

  test('December: what was shipped, and what was avoided', () => {
    const table = SCENARIO.slice(SCENARIO.indexOf('One copy, and changes'));
    // One full copy a night, and 100 GB of changes a day, both kept for seven days.
    const sent = copies(30).sent + transfer(100 * 30);
    const kept = storage(14_000 + 700);
    expect(row('Transfer', table)[3]).toBe(usd(sent));
    expect(row('Storage', table)[3]).toBe(usd(kept));
    expect(row('**Total**', table)[3]).toBe(`**${usd(sent + kept)}**`);
    expect(LESSON).toContain(`It costs ${usd(sent + kept - total(30))} a month more`);
    expect(LESSON).toContain(`= **${usd(total(360) - (sent + kept))} a month avoided.**`);
  });
});

describe('Performance and FinOps lesson 8: quiz', () => {
  test('question 1: what each way of sharing gives the teams', () => {
    const why = Object.fromEntries(quiz.q1.options.map((o) => [o.id, o.why]));
    expect(why.B).toContain(usd((30_000 * 8) / 48));
    expect(why.C).toContain(usd((30_000 * 30) / 80));
    expect(why.C).toContain(usd((30_000 * 30) / 80 - 9_000));
    expect(12_000 + 9_000 + 3_000 + 6_000).toBe(30_000);
    expect(quiz.q1.options.filter((o) => o.correct)).toHaveLength(1);
  });

  test('question 2: the extract adds up, and points to eight forgotten machines', () => {
    expect(1_500 + 600 + 300 + 250 + 350).toBe(3_000);
    expect(1_530 + 600 + 330).toBe(2_460);
    expect(200 + 1_152 + 50).toBe(1_402);
    expect(2_460 + 1_402 + 350).toBe(4_212);
    expect(Math.round((1_152 / 1_212) * 100)).toBe(95);
    expect((60 / 2_400) * 100).toBe(2.5);
    expect(1_152 / 24 / 6).toBe(8);
    const at = (day: number, hour: number): number => day * 24 + hour;
    expect((at(7, 3) - at(6, 18)) * 48).toBe(432);
    expect((at(9, 10) - at(7, 3)) * 48).toBe(2_640);
    expect((at(9, 10) - at(6, 18)) * 48).toBe(3_072);
    const endOfSunday = 6 * 3_000 + 6 * 48;
    const days = (100_000 - endOfSunday) / (3_000 + 1_152);
    expect(days).toBeCloseTo(19.7, 1);
    expect(Math.ceil(6 + days)).toBe(26);
    expect((days - 3 / 24) * 1_152).toBeCloseTo(22_500, -3);
  });

  test('question 3: the hard stop meets the storm month, and the loop outruns the bill', () => {
    const day = 60_000 / (65_000 / 30);
    expect(Math.ceil(day)).toBe(28);
    expect(30 - day).toBeCloseTo(2.3, 1);
    expect(Math.round((30 - day) * 24)).toBe(55);
    expect(30 * 24 * 60 * 0.001).toBeCloseTo(43.2, 1);
    expect(Math.round(40_000 / 60)).toBe(667);
    expect((40_000 / 60) * 24).toBeCloseTo(16_000, 6);
    expect((60 / 24) * 400).toBe(1_000);
  });

  test('the points of both open questions add up to 10', () => {
    expect(sum(quiz.q2.rubric.map((r) => r.points))).toBe(10);
    expect(sum(quiz.q3.rubric.map((r) => r.points))).toBe(10);
  });
});
