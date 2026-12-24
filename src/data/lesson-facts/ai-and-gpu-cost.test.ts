import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import quiz from '../quizzes/ai-and-gpu-cost';

// Every sourced figure here was checked against its source in December 2026.

const LESSON = readFileSync(
  new URL('../../content/lessons/performance-finops/07-ai-and-gpu-cost.mdx', import.meta.url),
  'utf8',
);

/** The first table row, from the given heading on, whose first cell starts with the text. */
function row(start: string, after = ''): string[] {
  const part = LESSON.slice(LESSON.indexOf(after));
  const line = part.split('\n').find((l) => l.startsWith(`| ${start}`)) ?? '';
  return line
    .split('|')
    .slice(1, -1)
    .map((cell) => cell.trim());
}

const usd = (amount: number, digits = 0): string =>
  `$${amount.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;

/** Claude Sonnet 5.6, dollars for a million tokens. */
const PRICE = { input: 2, write: 2.5, read: 0.1, output: 10 };
interface Call {
  shared: number;
  own: number;
  output: number;
}

/** The function that the lesson shows. */
function callCost(call: Call, hit: number, batch = false): number {
  const start = call.shared * (hit * PRICE.read + (1 - hit) * PRICE.write);
  const dollars = (start + call.own * PRICE.input + call.output * PRICE.output) / 1_000_000;
  return batch ? dollars / 2 : dollars;
}

const PLAIN: Call = { shared: 0, own: 8_000, output: 2_400 };
const CACHED: Call = { shared: 6_500, own: 1_500, output: 2_400 };
const BILL = 240_000;
const HALF = 300_000;
const WRITES = 13_000;
const inClass = HALF * callCost(CACHED, 1 - WRITES / HALF);

describe('Performance and FinOps lesson 7 figures', () => {
  test.each([
    [
      'Claude Sonnet 5.6, for each million tokens, December 2026',
      'Input $2, five-minute cache write $2.50, cache read $0.10, output $10',
    ],
    ['Shortest prompt that Claude Sonnet 5.6 can cache', '512 tokens'],
    ['Share of calls in a Claude batch that typically find the cache', '30% to 98%'],
  ])('%s', (label, value) => {
    expect(LESSON).toContain(`label: ${label}\n    value: '${value}'`);
  });

  test('the sourced claims are worded as their sources have them', () => {
    expect(LESSON).toContain(
      '“Percent of time over the past sample period during which one or more kernels was executing on the GPU”',
    );
    expect(LESSON).toContain('0.8 or more “necessary, but not sufficient”');
    expect(LESSON).toContain('36.9 times the throughput');
    expect(LESSON).toContain('slightly _slower_ than with 16 bits');
    expect(LESSON).toContain(
      'about 3.25 times the speed, one request at a time, with the small version on one card',
    );
    expect(LESSON).toContain('the promise is 24 hours');
  });

  test('the cost of a good answer includes checking and rejected answers', () => {
    const checking = (30 / 3_600) * 30;
    expect(checking).toBe(0.25);
    expect(row('**One good reply costs**').slice(1)).toEqual([
      `**${usd((0.002 + checking) / 0.8, 3)}**`,
      `**${usd((0.04 + checking) / 0.95, 3)}**`,
    ]);
  });

  test('600 output tokens cost as much as 3,000 input tokens', () => {
    expect(600 * PRICE.output).toBe(3_000 * PRICE.input);
  });

  test('the function in the lesson gives the costs in its comments', () => {
    expect(callCost(PLAIN, 0)).toBeCloseTo(0.04, 10);
    expect(callCost(CACHED, 1)).toBeCloseTo(0.02765, 10);
    expect(callCost(CACHED, 0)).toBeCloseTo(0.04325, 10);
    expect(callCost(PLAIN, 0, true)).toBeCloseTo(0.02, 10);
    expect(Math.round((0.04325 / 0.04 - 1) * 100)).toBe(8);
    expect(Math.round(((2_400 * PRICE.output) / 1e6 / 0.02765) * 100)).toBe(87);
  });

  test('a cache pays from one read for five minutes, and from two for an hour', () => {
    const saved = 1 - PRICE.read / PRICE.input;
    expect(saved).toBe(0.95);
    expect(row('**Reads needed within the time**').slice(1)).toEqual([
      `${(0.25 / saved).toFixed(2)}, so **one**`,
      `${(1 / saved).toFixed(2)}, so **two**`,
    ]);
    // Share of calls that must hit: write × (1 − h) + 0.05 × h = 1.
    expect(Math.round((0.25 / (1.25 - 0.05)) * 100)).toBe(21);
    expect(Math.round((1 / (2 - 0.05)) * 100)).toBe(51);
    expect(LESSON).toContain('21% for five minutes and 51% for one hour');
  });

  test('routing breaks even at 50% passed on', () => {
    expect(1 - (0.002 + 0.012) / 0.028).toBeCloseTo(0.5, 10);
    expect(0.012 / 0.002).toBeCloseTo(6, 10);
  });

  test('time to first token and speed give the total', () => {
    expect(1.5 + 2_400 / 60).toBe(41.5);
    expect(600 / 60).toBe(10);
  });

  test('memory decides how many requests fit', () => {
    const request = (800e3 * 2_048) / 1e9;
    expect(request).toBeCloseTo(1.6, 1);
    const weights = 13 * 2;
    expect(weights / 40).toBe(0.65);
    const cache = 40 * 0.3;
    expect(Math.floor(cache / request)).toBe(7);
    expect(13 * 0.5).toBe(6.5);
    expect(Math.floor((cache + weights - 6.5) / request)).toBe(19);
  });

  test('a fixed group with unequal answers wastes most of its places', () => {
    const answers = [100, 200, 300, 2_400];
    const useful = answers.reduce((a, b) => a + b, 0);
    expect(Math.round((useful / (answers.length * 2_400)) * 100)).toBe(31);
  });

  test.each([
    ['8 ', 8, 400],
    ['32 ', 32, 1_100],
    ['**64** ', 64, 1_500],
    ['128 ', 128, 1_600],
  ])('the load test row for %srequests at once', (start, atOnce, tokens) => {
    const cells = row(start, '| Requests at once').map((cell) => cell.replaceAll('**', ''));
    expect(cells[1]).toBe(tokens.toLocaleString('en-US'));
    expect(cells[3]).toBe(`${String(Math.round((1_000 * atOnce) / tokens))} ms`);
    expect(cells[4]).toBe(usd(12 / ((tokens * 3_600) / 1e6), 2));
  });

  test('ten servers for the peak cost more than renting by the token', () => {
    const essays = HALF / 160;
    expect(essays).toBe(1_875);
    const servers = (essays * 2_400) / 300 / 1_500;
    expect(servers).toBe(10);
    expect(LESSON).toContain(`they cost ${usd(servers * 160 * 12)} and are busy 8% of the time`);
    expect(LESSON).toContain(`Running all month, they cost ${usd(servers * 730 * 12)}`);
    const needed = (HALF * 2_400) / (1_500 * 3_600);
    expect(Math.round((needed / (servers * 160)) * 100)).toBe(8);
    const rented = inClass / ((HALF * 2_400) / 1e6);
    expect(rented).toBeCloseTo(11.8, 1);
    expect(Math.round((12 / 5.4 / rented) * 100)).toBe(19);
  });

  test('the scenario: both halves, the line and the bill', () => {
    expect(6e5 * callCost(PLAIN, 0)).toBeCloseTo(24_000, 6);
    expect(HALF * callCost(CACHED, 1)).toBeCloseTo(8_295, 6);
    const writes = (WRITES * CACHED.shared * (PRICE.write - PRICE.read)) / 1e6;
    expect(row('In class: 300,000, cached').slice(1)).toEqual([
      '$12,000',
      `$8,295 + ${usd(writes)} for cache writes`,
      usd(12_000 - inClass),
    ]);
    const after = inClass + HALF * callCost(PLAIN, 0, true);
    expect(Math.round(after / 100) * 100).toBe(14_500);
    expect(row('**AI feedback**')[3]).toBe(
      `$9,500: ${((9_500 / 24_000) * 100).toFixed(1)}% of the line`,
    );
    expect(row('The whole bill').slice(2)).toEqual([
      usd(BILL - 9_500),
      `${((9_500 / BILL) * 100).toFixed(1)}% of the bill`,
    ]);
    expect(row('One essay')[2]).toBe(usd(after / 6e5, 3));
    expect(Math.round(WRITES / 160)).toBe(81);
    expect(Math.round((6_000 / 9_500) * 30)).toBe(19);
    expect(Math.round(15_000 * (callCost(CACHED, 1) - callCost(PLAIN, 0, true)))).toBe(115);
  });

  test('the scenario: routing saves about $3,100 and costs 390 hours', () => {
    const small = (8_000 * 0.1 + 2_400 * 0.5) / 1e6; // Claude Haiku 5.5, prompts up to 100,000 tokens
    expect(small).toBeCloseTo(0.002, 10);
    const now = 14_500 / 6e5;
    const checked = (small + 0.012) * 0.75; // Half of the essays go through a batch at half price.
    const routed = checked + 0.35 * now;
    expect(usd(now, 4)).toBe('$0.0242');
    expect(usd(checked, 4)).toBe('$0.0105');
    expect(usd(routed, 4)).toBe('$0.0190');
    expect(Math.round((6e5 * (now - routed)) / 100) * 100).toBe(3_100);
    expect(Math.round((1 - checked / now) * 100)).toBe(57);
    const extraPoor = 6e5 * 0.65 * 0.02;
    expect(extraPoor).toBeCloseTo(7_800, 6);
    expect((extraPoor * 3) / 60).toBeCloseTo(390, 6);
    expect(390 * 30).toBe(11_700);
  });

  test('a five-minute cache in the batch would save between $215 and $1,806', () => {
    const uncached = (HALF * CACHED.shared * PRICE.input) / 1e6 / 2;
    const saves = (hit: number, write: number): number =>
      uncached * (1 - write * (1 - hit) - 0.05 * hit);
    expect(LESSON).toContain(
      `between ${usd(saves(0.3, 1.25))} and ${usd(saves(0.98, 1.25))} more a month`,
    );
    expect(saves(0.3, 2)).toBeLessThan(0);
  });

  test('question 1: the correct option saves the most', () => {
    const call = 0.004 + 0.016 + 0.01;
    const saves = {
      A: (2_000 * 1.9) / 1e6,
      B: call / 2,
      C: call - (call / 20 + (9_000 * 2) / 1e6 + 0.3 * call),
      D: 0.005,
    };
    expect(saves.A * 1e5).toBeCloseTo(380, 6);
    expect(saves.C * 1e5).toBeCloseTo(150, 6);
    expect(Math.max(...Object.values(saves))).toBe(saves.B);
    const best = quiz.q1.options.find((option) => option.correct);
    expect(best?.id).toBe('B');
    const longest = Math.max(...quiz.q1.options.map((option) => option.text.length));
    expect(best?.text.length).toBeLessThan(longest);
  });

  test('question 2: the extract adds up, and points to the share passed on', () => {
    const sum = (amounts: number[]): number => amounts.reduce((a, b) => a + b, 0);
    expect(sum([2_000, 1_000, 4_800, 3_000, 1_200])).toBe(12_000);
    expect(sum([2_080, 1_040, 18_720, 3_050, 1_210])).toBe(26_100);
    expect(Math.round((13_920 / 14_100) * 100)).toBe(99);
    expect((26_100 / 1_040).toFixed(2)).toBe('25.10');
    expect(4_800 / 0.04 / 1e6).toBeCloseTo(0.12, 10);
    expect(18_720 / 0.04 / 1.04e6).toBeCloseTo(0.45, 10);
    expect((5 * 12 + 8 * 51.5 + 7 * 51.7 + 10 * 51.6) / 30).toBeCloseTo(45, 1);
    expect(1.04e6 * 0.12 * 0.04).toBeCloseTo(4_992, 6);
    const daily = 1.04e6 / 30;
    expect(Math.round(daily * 10 * 0.05 * 0.04)).toBe(693);
    expect(Math.round((daily * (0.516 - 0.12) * 0.04) / 10) * 10).toBe(550);
    expect(1.04e6 * 0.04).toBe(41_600);
  });

  test('question 3: nine servers, nights and the price of rejected answers', () => {
    const month = 730 * 12;
    expect(12 * month).toBe(105_120);
    expect(Math.ceil(480 / 64) + 1).toBe(9);
    expect(480 / 8).toBeLessThan(64);
    expect(3 * month).toBe(26_280);
    // Nights run from 22:00 to 05:30, when the servers start again.
    const nights = (7 * month * 7.5) / 24;
    expect(Math.round(nights / 100) * 100).toBe(19_200);
    expect(Math.round((26_280 + nights) / 100) * 100).toBe(45_400);
    expect(7 * month).toBe(61_320);
    expect(6 * month - 240_000 * 0.03 * 4).toBe(23_760);
    expect([12 * 64, 9 * 64]).toEqual([768, 576]);
  });

  test.each([quiz.q2, quiz.q3])('the rubric adds up to ten', ({ rubric }) => {
    expect(rubric.reduce((points, item) => points + item.points, 0)).toBe(10);
  });
});
