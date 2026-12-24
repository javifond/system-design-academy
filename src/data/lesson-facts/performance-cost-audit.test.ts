import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import quiz from '../quizzes/performance-cost-audit';

// Every sourced figure and quotation here was checked against its source in December 2026.

const LESSON = readFileSync(
  new URL(
    '../../content/lessons/performance-finops/09-performance-cost-audit.mdx',
    import.meta.url,
  ),
  'utf8',
);

/** The cells of the first table row, from the given text on, that contains the name. */
function row(name: string, after = ''): string[] {
  const start = LESSON.indexOf(after);
  expect(start).toBeGreaterThanOrEqual(0);
  const line = LESSON.slice(start)
    .split('\n')
    .find((l) => l.startsWith('|') && l.includes(name));
  return (line ?? '')
    .split('|')
    .slice(1, -1)
    .map((cell) => cell.trim());
}

const usd = (amount: number, digits = 0): string =>
  `$${amount.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
const sum = (amounts: number[]): number => amounts.reduce((a, b) => a + b, 0);

const SCHOOLS = 3_000;
const DAY = 600;
const RANKED = 'Ten findings, ranked';
const DECIDED = '**What was decided:**';

/** The ten findings in the order of work: before, after and days. */
const FINDINGS = [
  { name: 'Forgotten test environments', before: 15_000, after: 6_000, days: 1 },
  { name: 'A free path from the encoders', before: 14_000, after: 8_600, days: 2 },
  { name: 'Planning page loads', before: 0, after: 0, days: 1 },
  { name: 'Old file versions', before: 23_000, after: 13_220, days: 3 },
  { name: 'rebuilds its validator', before: 50_000, after: 44_000, days: 3 },
  { name: 'Log lines that nobody reads', before: 20_000, after: 15_000, days: 3 },
  { name: 'Encoding on Spot', before: 18_000, after: 7_560, days: 10 },
  { name: 'AI feedback: a cache', before: 24_000, after: 14_500, days: 10 },
  { name: 'Services sized to their real use', before: 44_000, after: 33_000, days: 15 },
  { name: 'One query fixed', before: 30_000, after: 22_000, days: 5 },
];
const saved = (...numbers: number[]): number =>
  sum(FINDINGS.filter((_, i) => numbers.includes(i + 1)).map((f) => f.before - f.after));
const ALL = saved(1, 2, 3, 4, 5, 6, 7, 8, 9, 10);

const LINES: [string, number, number][] = [
  ['Services', 50_000, 33_000],
  ['Video encoding', 18_000, 7_560],
  ['Database', 30_000, 22_000],
  ['Video delivery', 38_000, 38_000],
  ['Internal transfer', 14_000, 8_600],
  ['Object storage', 23_000, 13_220],
  ['Telemetry', 20_000, 15_000],
  ['AI feedback', 24_000, 14_500],
  ['Test environments', 15_000, 6_000],
  ['Support and other', 8_000, 8_000],
];
const BEFORE = sum(LINES.map((line) => line[1]));
const AFTER = sum(LINES.map((line) => line[2]));

describe('Performance and FinOps lesson 9: sources', () => {
  test('Duolingo reports 20%, as a yearly rate, and gives no amount', () => {
    expect(LESSON).toContain('20% saved, as a yearly rate, “in just a few months”');
    expect(LESSON).toContain('The report gives no amounts');
    expect(LESSON).toContain('“impatiently waiting for task counts to also go down”');
  });

  test('the FinOps Foundation warns in both directions about commitments', () => {
    expect(LESSON).toContain('“may double count”');
    expect(LESSON).toContain(
      '“end up having to pay for a year for resources that no longer exist in their original form”',
    );
    expect(LESSON).toContain('“will almost always lead to paying more than a balanced approach”');
  });

  test('Amazon is quoted exactly', () => {
    expect(LESSON).toContain('“rarely pays back”');
    expect(LESSON).toContain('“only when costs spike or during annual budget planning”');
    expect(LESSON).toContain('“is paid for regardless”');
    expect(LESSON).toContain(
      '“does not move a metric the business cares about, the extra spend is hard to justify”',
    );
  });
});

describe('Performance and FinOps lesson 9: method', () => {
  test('cost of delay: the clean-up first', () => {
    expect(LESSON).toContain(`$300 a day × 21 = **${usd((9_000 / 30) * 21)}**`);
    expect(LESSON).toContain(`loses about **${usd(11_000 / 30)}**`);
  });

  test('savings on one line multiply', () => {
    expect(50_000 * 0.88).toBe(44_000);
    expect(44_000 * 0.75).toBe(33_000);
    expect(1 - 0.88 * 0.75).toBeCloseTo(0.34, 10);
    expect(50_000 * 0.37).toBe(18_500);
    expect(LESSON).toContain('12% + 25% = 37%, or $18,500 instead of $17,000');
    expect(LESSON).toContain(`${usd(18_500 - 17_000)} a month is missing`);
  });

  test('the proof is corrected for growth and season', () => {
    const without = [690_000 * 0.04, 300_000 * 0.04];
    expect(row('Without the change').slice(1)).toEqual(without.map((amount) => usd(amount)));
    expect(row('Saved by the change').slice(1)).toEqual([`**${usd(27_600 - 16_900)}**`, '**$0**']);
    expect(row('What a simple comparison says').slice(1)).toEqual([
      usd(24_000 - 16_900),
      usd(24_000 - 12_000),
    ]);
    const forecast = (14_500 / 600_000) * 690_000;
    expect(LESSON).toContain(`about ${usd(forecast)}`);
    expect(Math.round((16_900 / forecast - 1) * 100)).toBe(1);
  });

  test('three people for two weeks cost $18,000', () => {
    expect(3 * 10 * DAY).toBe(18_000);
    expect(LESSON).toContain('cost $18,000 at $600 a day');
  });
});

describe('Performance and FinOps lesson 9: the audit', () => {
  test('the lines add up to both bills', () => {
    expect(BEFORE).toBe(240_000);
    expect(AFTER).toBe(165_880);
    expect(BEFORE - AFTER).toBe(ALL);
    expect(ALL).toBe(74_120);
  });

  test.each(LINES)('%s: before, after and share', (name, before, after) => {
    const cells = row(name, DECIDED);
    expect(cells.slice(1, 3)).toEqual([usd(before), usd(after)]);
    if (after < before) {
      expect(cells[3]).toContain(`−${String(Math.round((1 - after / before) * 100))}%`);
    }
  });

  test('the total and the cost of a school', () => {
    expect(row('**Total**', DECIDED).slice(1)).toEqual([
      `**${usd(BEFORE)}**`,
      `**${usd(AFTER)}**`,
      `**−${((ALL / BEFORE) * 100).toFixed(1)}%**`,
    ]);
    expect(row('**Cost of a school**', DECIDED).slice(1)).toEqual([
      `**${usd(BEFORE / SCHOOLS, 2)}**`,
      `**${usd(AFTER / SCHOOLS, 2)}**`,
      `**−${usd(ALL / SCHOOLS, 2)}**`,
    ]);
  });

  test.each(FINDINGS.map((finding, index) => ({ ...finding, number: index + 1 })))(
    'finding $number: $name',
    ({ name, before, after, days, number }) => {
      const cells = row(name, RANKED);
      const saving = before - after;
      expect(cells[0]).toBe(String(number));
      if (saving > 0) expect(cells[2]).toBe(`${usd(before)} → ${usd(after)}`);
      expect(cells[3]).toBe(usd(saving));
      expect(cells[4]).toBe(String(days));
      expect(cells[5]).toBe(
        saving > 0 ? `${String(Math.round(((days * DAY) / saving) * 30))} days` : 'Never',
      );
    },
  );

  test('the findings together', () => {
    const days = sum(FINDINGS.map((finding) => finding.days));
    expect(row('**Together**', RANKED).slice(3)).toEqual([
      `**${usd(ALL)}**`,
      `**${String(days)}**`,
      `**${String(Math.round(((days * DAY) / ALL) * 30))} days**`,
    ]);
    expect(LESSON).toContain(`The work costs ${String(days)} days, or ${usd(days * DAY)} once`);
    const withAudit = days * DAY + 18_000;
    expect(LESSON).toContain(`Together that is ${usd(withAudit)}`);
    expect(Math.round((withAudit / ALL) * 30)).toBe(20);
  });

  test('the planning page agrees with Lesson 1', () => {
    expect(row('Planning page loads', RANKED)[2]).toBe('800 ms → 510 ms');
    expect((3_000_000 * (0.8 - 0.51)) / 3_600).toBeCloseTo(241.7, 1);
  });

  test('the plan over three months', () => {
    const start = BEFORE - saved(1);
    const first = start - saved(2, 3, 4, 5, 6);
    const second = first - saved(7, 8);
    const third = second - saved(9, 10);
    expect(row('January, done').slice(2)).toEqual([usd(saved(1)), usd(start)]);
    expect(row('First month').slice(2)).toEqual([usd(saved(2, 3, 4, 5, 6)), usd(first)]);
    expect(row('Second month').slice(2)).toEqual([usd(saved(7, 8)), usd(second)]);
    expect(row('Third month').slice(2)).toEqual([usd(saved(9, 10)), `**${usd(third)}**`]);
    expect(third).toBe(AFTER);
    expect(BEFORE - first).toBeGreaterThan(24_000);
  });

  test('how certain each part is', () => {
    const listed = saved(1, 2, 4, 6);
    const tested = saved(5, 8);
    const conditional = saved(7, 9, 10);
    expect(listed + tested + conditional).toBe(ALL);
    expect(LESSON).toContain(`That is ${usd(listed)}.`);
    expect(LESSON).toContain(`really go down: ${usd(tested)}.`);
    expect(LESSON).toContain(`**I promise the sum, ${usd(listed + tested)}.**`);
    expect(LESSON).toContain(`That is ${usd(conditional)}. I expect it`);
  });

  test('twelve times November is a wrong year', () => {
    expect(LESSON).toContain(`twelve is ${usd(ALL * 12)} a year?`);
    expect(LESSON).toContain(`That is ${usd(saved(1, 4, 5, 9, 10))} which does not depend`);
  });

  test('without the replica finding, the total is lower by $8,000', () => {
    expect(LESSON).toContain(`the total is ${usd(ALL - 8_000)}`);
  });

  test('two zones: the tempting sum, the error budget and the honest price', () => {
    const traffic = 320_000 * 0.02 * (1 - 1 / 2 / (2 / 3));
    expect(traffic).toBeCloseTo(1_600, 6);
    expect(LESSON).toContain(`It looks like ${usd(33_000 / 3 + traffic)} a month`);
    const allowed = 400e6 * 0.001;
    expect(allowed).toBe(400_000);
    const failedPerMinute = 400e6 / (20 * 8) / 60 / 2;
    expect(Math.round(allowed / failedPerMinute)).toBe(19);
    expect(LESSON).toContain('**19 minutes.**');
    expect((33_000 / 1.5) * 2).toBe(44_000);
  });

  test('a commitment before right-sizing', () => {
    expect(50_000 * 0.6).toBe(30_000);
    expect(33_000 * 0.6).toBeCloseTo(19_800, 6);
    expect(LESSON).toContain(`would pay ${usd(30_000 - 19_800)} a month for machines`);
  });

  test('video delivery is the largest line at the end', () => {
    expect(Math.max(...LINES.map((line) => line[2]))).toBe(38_000);
    expect(Math.round((38_000 / AFTER) * 100)).toBe(23);
    expect(LESSON).toContain(`save up to ${usd(38_000 * 0.1)}`);
  });
});

describe('Performance and FinOps lesson 9: quiz', () => {
  test('question 1: the order decides the bill', () => {
    const list = 40_000;
    const bills = {
      A: list * 0.8 * 0.7 * 0.75,
      B: list * 0.75,
      D: list * 0.7 * 0.75,
    };
    expect(bills.A).toBeCloseTo(16_800, 6);
    expect(bills.B).toBe(30_000);
    expect(bills.D).toBeCloseTo(21_000, 6);
    expect(list * (1 - 0.2 - 0.3 - 0.25)).toBeCloseTo(10_000, 6);
    expect(1 - bills.A / list).toBeCloseTo(0.58, 10);
    expect(list * 0.8 * 0.7 * 0.25).toBeCloseTo(5_600, 6);
    expect(quiz.q1.options.find((option) => option.correct)?.id).toBe('A');
  });

  test('question 2: the extract adds up, and all cold files were read twice', () => {
    const february = [30_000, 12_000, 20_000, 16_000, 0, 9_000, 6_000];
    const march = [30_600, 12_000, 22_000, 6_400, 24_000, 4_500, 6_000];
    expect(sum(february)).toBe(93_000);
    expect(sum(march)).toBe(105_500);
    expect(Math.round((105_500 / 93_000 - 1) * 100)).toBe(13);
    expect(800_000 * 0.02).toBe(16_000);
    expect(200_000 * 0.02 + 600_000 * 0.004).toBe(6_400);
    expect(24_000 / 0.02 / 600_000).toBe(2);
    expect(20_000 * 1.1).toBeCloseTo(22_000, 6);
    expect(95_600 - 9_600 - 4_500).toBe(81_500);
    expect(105_500 - 81_500).toBe(24_000);
    expect(24_000 / 9_600).toBe(2.5);
    // 8 and 22 March 2026 are the second and the fourth Sunday.
    expect([8, 22].map((day) => new Date(Date.UTC(2026, 2, day)).getUTCDay())).toEqual([0, 0]);
  });

  test('question 3: the work that saves nothing makes the largest saving possible', () => {
    const machines = 27_000;
    const fuller = machines * (1 - 40 / 60);
    expect(fuller).toBeCloseTo(9_000, 6);
    expect((machines - fuller) * 0.2).toBeCloseTo(3_600, 6);
    expect(4_000 + 9_000 + 3_600).toBe(16_600);
    expect(4_000 + machines * 0.2).toBe(9_400);
    expect(machines * 0.8).toBeCloseTo(21_600, 6);
    expect((60 * 3) / 2).toBe(90);
    expect((40 * 3) / 2).toBe(60);
    expect(28 * 24 * 60 * 0.0005).toBeCloseTo(20.2, 1);
    expect(Math.round(360 / 20.16)).toBe(18);
    expect((18 * DAY) / 9_000).toBe(1.2);
    expect((2 + 15 + 3) * DAY).toBe(12_000);
  });

  test('the rubric of each open question adds up to 10', () => {
    for (const question of [quiz.q2, quiz.q3]) {
      expect(sum(question.rubric.map((point) => point.points))).toBe(10);
    }
  });
});
