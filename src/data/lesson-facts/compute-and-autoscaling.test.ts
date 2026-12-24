import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import quiz from '../quizzes/compute-and-autoscaling';

// Every sourced figure here was checked against its source on 24 December 2026.

const LESSON = readFileSync(
  new URL(
    '../../content/lessons/performance-finops/05-compute-and-autoscaling.mdx',
    import.meta.url,
  ),
  'utf8',
);
const SCENARIO = LESSON.slice(LESSON.indexOf('## Production scenario'));

const usd = (amount: number): string => `$${Math.round(amount).toLocaleString('en-US')}`;
const percent = (share: number, digits = 0): string => `${(share * 100).toFixed(digits)}%`;

/** The cells of the first table row that starts with the text. */
function row(start: string, text = LESSON): string[] {
  const line = text.split('\n').find((l) => l.startsWith(`| ${start}`)) ?? '';
  return line
    .split('|')
    .slice(1, -1)
    .map((cell) => cell.trim());
}

// Amazon, US East (N. Virginia), Linux, December 2026, dollars an hour.
const INTEL = 0.84672; // m8i.4xlarge
const ARM = 0.71808; // m8g.4xlarge
const PLAN = 0.62207; // m8i.4xlarge, one-year Compute Savings Plan, nothing upfront

const BILL = 240_000;
const NOVEMBER = 720;

describe('Performance and FinOps lesson 5: sourced facts', () => {
  test('versions and defaults', () => {
    expect(LESSON).toContain('Since Kubernetes 1.35, resizing a running one is a stable feature');
    expect(LESSON).toContain('Since Kubernetes 1.37, the built-in autoscaler can go to zero');
    expect(LESSON).toContain('The feature is in beta and on by default.');
    expect(LESSON).toContain('takes the 90th percentile and adds 15% by default');
    expect(LESSON).toContain('A sample loses half of its weight every 24 hours');
    expect(LESSON).toContain('with at most 10% of the nodes disturbed at a time');
  });

  test('Spot: the notice, and what Karpenter does with the two signals', () => {
    expect(LESSON).toContain('A notice comes **two minutes** before, on a “best effort” basis');
    expect(LESSON).toContain('and not to the recommendation <Cite id="karpenter-disruption" />');
    expect(LESSON).toContain('at least 10 types, and all zones');
  });

  test('Arm: price difference and break-even', () => {
    expect(LESSON).toContain(`$${String(INTEL)} an hour`);
    expect(LESSON).toContain(`$${String(ARM)} an hour, **${percent(1 - ARM / INTEL, 1)} less**`);
    expect(LESSON).toContain(`0.71808 ÷ 0.84672 = ${percent(ARM / INTEL, 1)}`);
  });

  test('the Spot discounts that were found for nine machines with 16 processors', () => {
    const onDemandAndSpot = [
      [0.612, 0.2646], // c6a
      [0.68, 0.3509], // c6i
      [0.82112, 0.3413], // c7a
      [0.58, 0.2167], // c7g
      [0.714, 0.3001], // c7i
      [0.86216, 0.3326], // c8a
      [0.63808, 0.228], // c8g
      [0.74968, 0.3058], // c8i
      [0.69552, 0.2744], // c9g
    ] as const;
    const discounts = onDemandAndSpot.map(([list, spot]) => 1 - spot / list);
    expect(discounts).toHaveLength(9);
    expect(percent(Math.min(...discounts))).toBe('48%');
    expect(percent(Math.max(...discounts))).toBe('64%');
    expect(LESSON).toContain('found 48% to 64% below');
  });

  test('a one-year plan: break-even, and one machine for a year', () => {
    expect(LESSON).toContain(`$0.62207 ÷ $0.84672 = **${percent(PLAN / INTEL, 1)}**`);
    const plan = PLAN * 8_760;
    expect(LESSON).toContain(`The plan costs ${usd(plan)} a year`);
    const cases = [
      ['Every hour ', 8_760, 'save'],
      ['Every hour except in August', 8_760 - 31 * 24, 'save'],
      ['Every hour, but only in 39 school weeks', 39 * 7 * 24, 'save'],
      ['From 07:00 to 17:00', 190 * 10, 'lose'],
    ] as const;
    for (const [name, hours, verb] of cases) {
      const cells = row(name);
      expect(cells[1]).toContain(hours.toLocaleString('en-US'));
      if (hours < 8_760) expect(cells[1]).toContain(percent(hours / 8_760, 1));
      expect(cells[2]).toBe(usd(INTEL * hours));
      const difference = INTEL * hours - plan;
      expect(difference > 0 ? 'save' : 'lose').toBe(verb);
      expect(cells[3]?.replaceAll('*', '')).toBe(`${verb} ${usd(Math.abs(difference))}`);
    }
    expect((744 * INTEL) / (8_760 * (INTEL - PLAN))).toBeCloseTo(0.32, 2); // “a third”
  });
});

describe('Performance and FinOps lesson 5: worked sums', () => {
  test('shares of what is paid for', () => {
    expect(row('Containers: requested')[2]).toBe(percent(450 / 512));
    expect(row('Used in the busiest hours')[2]).toBe(`**${percent(220 / 512)}**`);
    expect(row('Used at night')[2]).toBe(`**${percent(10 / 512)}**`);
  });

  test('a limit of half a processor stretches 120 ms of work to 220 ms', () => {
    let work = 120;
    let clock = 0;
    while (work > 50) {
      work -= 50;
      clock += 100;
    }
    expect(clock + work).toBe(220);
    expect(LESSON).toContain('220 ms instead of 120 ms');
  });

  test('requests, packing and queue targets', () => {
    expect(0.49 * 1.15).toBeCloseTo(0.56, 2);
    expect((15 - 3 * 4) / 15).toBe(0.2);
    expect(64 / 8 / 16).toBeLessThanOrEqual(0.5);
    expect(0.6 * 2).toBe(1.2);
    expect(LESSON).toContain('10 ÷ 2 = 5 tasks');
    expect(LESSON).toMatch(/averageValue: '5'/);
  });

  test('share of the work that is repeated', () => {
    expect(8 / 2 / 100).toBe(0.04);
    expect(10 / 60 / 2 / 100).toBeLessThan(0.001);
  });
});

describe('Performance and FinOps lesson 5: scenario', () => {
  const nodeHours = { kept: 40 * NOVEMBER, school: 26 * 210, other: 9 * 510 };
  const after = nodeHours.kept + nodeHours.school + nodeHours.other;

  test('the services line before', () => {
    expect(72 * 16).toBe(40 * 16 + 512);
    expect(usd(72 * NOVEMBER * INTEL)).toBe('$43,894');
    expect(43_894 + 106).toBe(44_000);
    expect(21 * 10).toBe(210);
    expect(NOVEMBER - 210).toBe(510);
  });

  test('26 nodes at the peak, which survive the loss of a zone, and 20 do not', () => {
    const requested = 220 / 0.6;
    expect(Math.round(requested)).toBe(367);
    expect(Math.round(requested / 0.6 / 10) * 10).toBe(610);
    expect(requested / (26 * 16)).toBeCloseTo(0.88, 2);
    const left = 26 - Math.ceil(26 / 3); // the zones hold 9, 9 and 8 nodes
    expect(left).toBe(17);
    expect(left * 16).toBe(272);
    expect(percent(220 / (left * 16))).toBe('81%');
    expect(LESSON).toContain('272 processors for a load of 220: 81% busy');
    expect(Math.ceil(610 / 26) * 2).toBe(48); // GB of memory requested on a node with 64
    expect(((20 * 2) / 3) * 16).toBeLessThan(220);
    expect((9 * 16 * 0.8) / 220).toBeCloseTo(0.52, 2); // “about half of the morning peak”
  });

  test('the services line after', () => {
    expect(row('Left alone', SCENARIO).slice(1)).toEqual(['28,800', usd(nodeHours.kept * INTEL)]);
    expect(row('School hours', SCENARIO).slice(1)).toEqual([
      '5,460',
      usd(nodeHours.school * INTEL),
    ]);
    expect(row('Other hours', SCENARIO).slice(1)).toEqual(['4,590', usd(nodeHours.other * INTEL)]);
    expect(row('**After**', SCENARIO).slice(1)).toEqual([
      '**38,850**',
      `**${usd(after * INTEL)}**`,
    ]);
    expect(Math.round((after * INTEL + 106) / 100) * 100).toBe(33_000);
    const saved = 72 * NOVEMBER - after;
    expect((6 * NOVEMBER) / saved).toBeCloseTo(1 / 3, 2);
    expect((17 * 510) / saved).toBeCloseTo(2 / 3, 2);
  });

  test('encoding on Spot, and its break-even', () => {
    expect(18_000 * 0.4 * 1.05).toBeCloseTo(7_560, 6);
    expect(1 / 0.4 - 1).toBe(1.5); // more than the whole work repeated
  });

  test('shares of the lines and of the bill', () => {
    expect(row('Services  ', SCENARIO.slice(SCENARIO.indexOf('Share of the line')))).toEqual([
      'Services',
      '$44,000',
      '$33,000',
      `$11,000: ${percent(11_000 / 44_000)}`,
      percent(11_000 / BILL, 1),
    ]);
    expect(row('Video encoding', SCENARIO)).toEqual([
      'Video encoding',
      '$18,000',
      '$7,560',
      `$10,440: ${percent(10_440 / 18_000)}`,
      percent(10_440 / BILL, 2),
    ]);
    expect(row('**Both**', SCENARIO)).toEqual([
      '**Both**',
      '**$62,000**',
      '**$40,560**',
      `**$21,440: ${percent(21_440 / 62_000)}**`,
      `**${percent(21_440 / BILL, 1)}**`,
    ]);
  });

  test('what a plan for all nodes would cost, and what the early hour costs', () => {
    expect(SCENARIO).toContain(`${usd(72 * NOVEMBER * PLAN)} a month`);
    expect(9 + 40).toBe(49);
    expect(SCENARIO).toContain(`= ${usd(17 * 21 * INTEL)} a month`);
    expect(usd(40 * NOVEMBER * INTEL)).toBe('$24,386'); // “$24,000 of nodes alone”
  });
});

describe('Performance and FinOps lesson 5: quiz', () => {
  test('question 1 has B as its answer', () => {
    expect(quiz.q1.options.find((option) => option.correct)?.id).toBe('B');
  });

  test('question 2: the extract adds up, and memory explains the 48 nodes', () => {
    const sum = (amounts: number[]): number => amounts.reduce((a, b) => a + b, 0);
    expect(sum([8_928, 6_000, 2_100, 1_900, 1_500])).toBe(20_428);
    expect(sum([14_285, 6_000, 2_140, 1_930, 1_500])).toBe(25_855);
    expect(percent(25_855 / 20_428 - 1)).toBe('27%');
    expect(30 * 744 * 0.4).toBeCloseTo(8_928, 6);
    expect(usd(48 * 744 * 0.4)).toBe('$14,285');
    expect(percent(5_357 / 8_928)).toBe('60%');
    expect(percent(5_357 / 5_427)).toBe('99%');
    expect(84 + 126).toBe(210);
    expect((210 * 4) / 28).toBe(30);
    expect(Math.floor(7.5) * 30).toBe(210);
    expect((126 * 4 + 84 * 10) / 28).toBe(48);
    // The boxes really fit: 42 nodes with 2 × 10 GB and 2 × 4 GB, and 6 nodes with 7 × 4 GB.
    expect([42 * 2, 42 * 2 + 6 * 7]).toEqual([84, 126]);
    expect(percent(210 / (48 * 7.5))).toBe('58%');
    expect(4.3 * 1.15).toBeCloseTo(4.9, 1);
    expect((126 * 4 + 84 * 5) / 28).toBe(33);
    // 21 nodes with 4 × 5 GB and 2 × 4 GB, and 12 nodes with 7 × 4 GB.
    expect([21 * 4, 21 * 2 + 12 * 7]).toEqual([84, 126]);
    expect(usd(33 * 744 * 0.4)).toBe('$9,821');
    expect((84 * 6) / 28).toBe(18);
  });

  test('question 3: the three ideas, and the combination', () => {
    const today = 36 * 720 * 0.8;
    expect(usd(today)).toBe('$20,736');
    const hours = 36 * 150 + 12 * 570;
    expect(hours).toBe(12_240);
    const schedule = hours * 0.8;
    expect([usd(schedule), usd(today - schedule)]).toEqual(['$9,792', '$10,944']);
    expect([usd(today * 0.4), usd(today * 0.6)]).toEqual(['$8,294', '$12,442']);
    expect([usd(today * 0.74), usd(today * 0.26)]).toEqual(['$15,345', '$5,391']);
    const plan = 12 * 720 * 0.8 * 0.26;
    expect([usd(plan), usd(schedule - plan)]).toEqual(['$1,797', '$7,995']);
    expect(percent(150 / 720)).toBe('21%');
    expect(24 * 30 * 0.8).toBeCloseTo(576, 6);
    expect(12 * 150 * 0.8 * 0.6).toBeCloseTo(864, 6);
    expect(30 * 24 * 60 * 0.001).toBeCloseTo(43.2, 6);
  });

  test('the rubrics of questions 2 and 3 add up to ten points', () => {
    for (const { rubric } of [quiz.q2, quiz.q3])
      expect(rubric.reduce((sum, item) => sum + item.points, 0)).toBe(10);
  });
});
