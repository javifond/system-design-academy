import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { EXAMPLE_PATH } from '../../widgets/availability-calculator/copy';

const LESSON = readFileSync(
  new URL('../../content/lessons/foundations/02-capacity-and-scaling.mdx', import.meta.url),
  'utf8',
);

const path = (copies: Record<string, number>): number =>
  EXAMPLE_PATH.filter((stage) => copies[stage.name] !== 0).reduce(
    (total, { name, availability }) =>
      total * (1 - (1 - availability / 100) ** (copies[name] ?? 1)),
    1,
  ) * 100;

describe('Lesson 2 facts', () => {
  test('the checkout path is the calculator’s example, and its sums hold', () => {
    for (const stage of EXAMPLE_PATH) expect(LESSON).toContain(`${String(stage.availability)}%`);
    expect(path({}).toFixed(2)).toBe('99.74');
    expect(path({ 'App server': 2, Database: 2 }).toFixed(2)).toBe('99.89');
    expect(path({ 'App server': 2, Database: 2, 'Payment provider': 0 }).toFixed(2)).toBe('99.99');
    expect(LESSON).toMatch(/multiplied, \*\*99\.74%\*\*/);
    expect(LESSON).toMatch(/database: 99\.89%/);
  });

  test('fan-out shares match 1 − 0.99ⁿ', () => {
    const slow = (n: number): number => Math.round((1 - 0.99 ** n) * 100);
    expect([slow(100), slow(10), slow(50)]).toEqual([63, 10, 39]);
    expect(LESSON).toMatch(/63% of requests are slow/);
    expect(LESSON).toMatch(/At 10 servers it is 10%, at 50 it is about 40%/);
  });

  test('Envoy’s panic threshold is 50%', () => {
    expect(LESSON).toMatch(/below 50% healthy hosts, Envoy by default ignores health status/);
  });

  test('the scenario’s autoscaler does what the Kubernetes formula says', () => {
    const TARGET = 60;
    expect(Math.ceil((6 * 100) / TARGET)).toBe(10);
    const average = (4 * 100 + 4 * 30) / 8;
    expect(average).toBe(65);
    expect(Math.abs(average / TARGET - 1)).toBeLessThan(0.1);
    expect(LESSON).toMatch(/asked for 10 servers/);
    expect(LESSON).toMatch(/average 65%, within the autoscaler’s tolerance/);
  });
});
