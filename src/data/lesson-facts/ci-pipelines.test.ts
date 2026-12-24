import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import quiz from '../quizzes/ci-pipelines';

// Every sourced figure here was checked against its source in December 2026.

const LESSON = readFileSync(
  new URL('../../content/lessons/testing-deployment/03-ci-pipelines.mdx', import.meta.url),
  'utf8',
);
const literal = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const gb = (value: number): string => value.toLocaleString('en-GB');
const sum = (values: number[]): number => values.reduce((a, b) => a + b, 0);

/** The table row whose first cell starts with the given text, as trimmed cells without bold. */
function row(start: string): string[] {
  const line = LESSON.split('\n').find((l) => l.replaceAll('*', '').startsWith(`| ${start}`)) ?? '';
  return line
    .replaceAll('*', '')
    .split('|')
    .slice(1, -1)
    .map((cell) => cell.trim());
}

describe('Testing and deployment lesson 3 figures', () => {
  test.each([
    [
      'DORA’s upper limit for the automated tests in a pipeline',
      'About 10 minutes',
      'false',
      'dora-ci',
    ],
    ['Google’s average wait to submit a change, in 2020', 'Around 11 minutes', 'false', 'swe-ci'],
    [
      'Share of false alarms that Google accepts from a new static analysis check',
      'Less than 10%',
      'false',
      'swe-static',
    ],
    ['How long GitHub lets a job run if you set no limit', '360 minutes', 'false', 'gh-syntax'],
  ])('%s', (label, value, illustrative, source) => {
    expect(LESSON).toMatch(
      new RegExp(
        `label: ${literal(label)}\\n\\s+value: '${literal(value)}'\\n\\s+illustrative: ${illustrative}\\n\\s+sourceId: ${source}\\n`,
      ),
    );
  });

  test('what GitHub does with skipped checks', () => {
    expect(row('The whole workflow was skipped').slice(1)).toEqual([
      '“Pending”, for ever',
      'The merge is blocked',
    ]);
    expect(row('One job was skipped by its `if`').slice(1)).toEqual([
      '“Success”',
      'The merge is allowed',
    ]);
    expect(row('A job was skipped because a job that it `needs` failed')[2]).toBe(
      'The merge may be allowed',
    );
    expect(LESSON).toMatch(/By default the restrictions do not apply to them/);
  });

  test('other limits from the documentation', () => {
    expect(LESSON).toMatch(/GitHub Team plan runs at most 60 standard jobs at once/);
    expect(LESSON).toMatch(/removes a cache that nobody used for seven days/);
    expect(LESSON).toMatch(/passes the rest in more than 95% of cases/);
    expect(LESSON).toMatch(/three or fewer active branches/);
  });

  test('the workflow keeps its versions, its triggers and a gate that cannot be skipped', () => {
    const yaml = /```yaml\n([\s\S]*?)```/.exec(LESSON)?.[1] ?? '';
    const used = new Set([...yaml.matchAll(/uses: (\S+)/g)].map((m) => m[1]));
    expect([...used].sort()).toEqual([
      'actions/checkout@v7',
      'actions/download-artifact@v8',
      'actions/upload-artifact@v7',
      'pnpm/setup@v3',
    ]);
    expect(yaml).toMatch(/on:\n {2}pull_request:\n {2}merge_group:\n/);
    expect(yaml).toMatch(/permissions:\n {2}contents: read\n/);

    const gate = yaml.slice(yaml.indexOf('  gate:'));
    const jobs = [...yaml.slice(yaml.indexOf('jobs:')).matchAll(/^ {2}(\w+):$/gm)].map((m) => m[1]);
    expect(gate).toContain('if: ${{ always() }}');
    expect(gate).toContain(`needs: [${jobs.filter((job) => job !== 'gate').join(', ')}]`);
    for (const result of ['failure', 'cancelled', 'skipped']) {
      expect(gate).toContain(`contains(needs.*.result, '${result}')`);
    }
  });

  test('the worked example of the longest path', () => {
    const [lint, types, unit, build, browser] = [2, 4, 7, 5, 12];
    const wait = (browserJob: number) => Math.max(lint, types, unit, build + browserJob);
    const split = (machines: number) => 2 + 10 / machines;
    const total = sum([lint, types, unit, build, browser]);
    const shardedTotal = lint + types + unit + build + 5 * split(5);

    expect(row('Run everything in a row').slice(1)).toEqual([String(total), String(total)]);
    expect(row('Run side by side').slice(1)).toEqual([
      `5 + 12 = ${String(wait(browser))}`,
      String(total),
    ]);
    expect(row('Make lint twice as fast').slice(1)).toEqual([
      `still ${String(wait(browser))}`,
      String(total - lint / 2),
    ]);
    expect(row('Instead, split the browser tests').slice(1)).toEqual([
      `5 + 4 = ${String(wait(split(5)))}`,
      String(shardedTotal),
    ]);
    expect(row('Then let everything wait').slice(1)).toEqual([
      `4 + 5 + 4 = ${String(types + build + split(5))}`,
      String(shardedTotal),
    ]);
    expect(split(10)).toBe(3);
    expect(10 * split(10) - 5 * split(5)).toBe(10);
  });

  test('the scenario’s job graph, before and after', () => {
    const before = [3, 3, 5, 8, 6, 1 + 12, 2 + 8];
    expect(sum(before)).toBe(48);
    expect(LESSON).toContain(`${before.join(' + ')} = 48`);

    const after = {
      Lint: { each: 1 + 3, machines: 1 },
      Types: { each: 1 + 5, machines: 1 },
      'Unit tests': { each: 1 + 8, machines: 1 },
      Build: { each: 1 + 4, machines: 1 },
      'Integration tests': { each: 1 + 1 + 12 / 3, machines: 3 },
      'End-to-end tests': { each: 1 + 2 + 8 / 4, machines: 4 },
    };
    const scenario = LESSON.slice(LESSON.indexOf('## Production scenario')).split('\n');
    for (const [step, { each, machines }] of Object.entries(after)) {
      const cells = (scenario.find((l) => l.startsWith(`| ${step} `)) ?? '')
        .split('|')
        .slice(1, -1)
        .map((c) => c.trim());
      expect(cells[2], step).toMatch(new RegExp(`= ${String(each)}(,|$)`));
      expect(cells.slice(3), step).toEqual([String(machines), String(each * machines)]);
    }

    const wait = Math.max(
      after.Lint.each,
      after.Types.each,
      after['Unit tests'].each,
      after['Integration tests'].each,
      after.Build.each + after['End-to-end tests'].each,
    );
    const machines = sum(Object.values(after).map((job) => job.machines));
    const machineTime = sum(Object.values(after).map((job) => job.each * job.machines));
    expect([wait, machines, machineTime]).toEqual([10, 11, 62]);
    expect(row('Total').slice(1)).toEqual(['48', '10, the longest path', '11', '62']);
    expect(LESSON).toMatch(/value: '48 and 10 minutes'/);
    expect(LESSON).toMatch(/value: '48 and 62 minutes'/);
    // Five runs of 12 simultaneous jobs fill the 60 jobs of a Team plan, and the sixth waits.
    expect(60 / 12).toBe(5);
    expect(LESSON).toMatch(
      /If a run needs 12 at the same moment, the sixth simultaneous run has to wait/,
    );
    expect(LESSON).toContain(
      `That is ${String(2 * machineTime)} machine minutes, so the 14 changes cost ${gb(14 * 2 * machineTime)}, where the large one cost ${String(2 * 48)}`,
    );
  });

  test('the scenario’s clock and its loss', () => {
    const at = (time: string): number => {
      const [h = 0, m = 0] = time.split(':').map(Number);
      return h * 60 + m;
    };
    for (const time of ['15:20', '16:08', '16:58', '17:30', '18:50', '10:02', '10:08', '10:40']) {
      expect(LESSON).toContain(time);
    }
    expect(at('16:08') - at('15:20')).toBe(48);
    expect(at('16:58') - at('16:08')).toBeGreaterThanOrEqual(48);
    expect(at('10:06') - at('10:02')).toBe(4);
    expect(at('10:08') - at('10:02')).toBe(6);
    expect(at('10:30') - at('10:20')).toBe(10);
    expect(at('10:50') - at('10:40')).toBe(10);

    const minutes = at('18:50') - at('17:30');
    const orders = minutes * 300;
    expect(LESSON).toContain(
      `In ${String(minutes)} minutes there were ${gb(orders)} orders, and 2% of them, ${String(orders * 0.02)},`,
    );
    expect((8 * 60) / 48).toBe(10);
    expect(LESSON).toMatch(/that allows 10 merges in a working day of 8 hours/);
  });

  test('the arithmetic in the quiz', () => {
    const right = quiz.q1.options.find((option) => option.correct);
    const beforeQ1 = 3 + 4 + 6 + 5 + 21;
    const afterQ1 = 3 + 4 + 6 + 5 + 6 * (3 + 18 / 6);
    expect(right?.why).toContain(`5 + 3 + 18 ÷ 6 = ${String(5 + 3 + 18 / 6)} minutes`);
    expect(right?.why).toContain(
      `from ${String(beforeQ1)} to ${String(afterQ1)} minutes, ${String(Math.round((afterQ1 / beforeQ1 - 1) * 100))}% more`,
    );

    const answer = quiz.q3.modelAnswer;
    const capacity = 40 * 600;
    const pulls = 330 * 36;
    const queue = 110 * 66;
    expect(answer).toContain(`40 × 600 = ${gb(capacity)}`);
    expect(answer).toContain(`330 × 60 = ${gb(330 * 60)}`);
    expect(answer).toContain(`${String(Math.round(((330 * 60) / capacity) * 100))}% on average`);
    expect(answer).toContain(`only ${String(Math.floor(600 / 22))} merges fit`);
    expect(answer).toContain(`which makes ${gb(440 * 60)}`);
    expect(answer).toContain(`2 + 20 ÷ 4 = ${String(2 + 20 / 4)} minutes`);
    expect(answer).toContain(`330 × 36 = ${gb(pulls)}. Queue: 110 × 66 = ${gb(queue)}`);
    expect(answer).toContain(
      `Together ${gb(pulls + queue)}, or ${String(Math.round(((pulls + queue) / capacity) * 100))}%`,
    );
    expect(answer).toContain(`from ${String(6 * 45)} to under 30`);
  });
});
