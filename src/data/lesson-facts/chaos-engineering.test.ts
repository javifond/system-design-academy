import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import quiz from '../quizzes/chaos-engineering';

// Every sourced figure here was checked against its source in December 2026.

const LESSON = readFileSync(
  new URL('../../content/lessons/testing-deployment/08-chaos-engineering.mdx', import.meta.url),
  'utf8',
);
const literal = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const minutes = (clock: string): number => {
  const [h = 0, m = 0] = clock.split(':').map(Number);
  return h * 60 + m;
};

/** The table row whose first cell is the given text, as trimmed cells. */
function row(first: string): string[] {
  const line = LESSON.split('\n').find((l) => l.startsWith(`| ${first} `)) ?? '';
  return line
    .split('|')
    .slice(1, -1)
    .map((cell) => cell.trim());
}

const PER_SECOND = 5;
const POOL = 40;
const SLOW = 30;

describe('Testing and deployment lesson 8 figures', () => {
  test.each([
    [
      'Most traffic that Netflix’s experiments may touch at once, in any one region (2019)',
      '5%',
      'netflix-chap',
    ],
    [
      'Catastrophic failures caused by wrong handling of errors that the software had reported, in a study of five systems (2014)',
      '92%',
      'simple-testing',
    ],
    [
      'How long GitLab.com was down in 2017, when its backups turned out to be missing',
      'About 18 hours',
      'gitlab-2017',
    ],
  ])('%s', (label, value, source) => {
    expect(LESSON).toMatch(
      new RegExp(
        `label: ${literal(label)}\\n\\s+value: '${literal(value)}'\\n\\s+illustrative: false\\n\\s+sourceId: ${source}\\n`,
      ),
    );
  });

  test('the text agrees with the published limits and studies', () => {
    expect(LESSON).toMatch(/weekdays from 9 to 5, at most 5% of traffic in a region at once/);
    expect(LESSON).toMatch(/198 failures in five widely used distributed systems found that 92%/);
    expect(LESSON).toMatch(/In 58% of the catastrophic failures, simple tests/);
    expect(LESSON).toMatch(/down for about 18 hours, and database changes made after 17:20/);
    expect(LESSON).toMatch(/Toxiproxy README \(version 2\.13\.0, October 2026\)/);
  });

  test('connections needed follow from rate × time', () => {
    const needed = (seconds: number) => String(PER_SECOND * seconds);
    expect(row('Is healthy').slice(1, 3)).toEqual(['0.4 seconds', needed(0.4)]);
    expect(row('Answers slowly').slice(1, 3)).toEqual(['8 seconds', needed(8)]);
    expect(row('Hangs').slice(1, 3)).toEqual(['30 seconds', needed(SLOW)]);
    expect(row('Hangs')[3]).toBe(
      `Full after ${String(POOL / PER_SECOND)} seconds. At most ${String((POOL / SLOW) * 60)} payments a minute, of ${String(PER_SECOND * 60)}`,
    );
    expect(LESSON).toContain(`value: '${needed(0.4)} and ${needed(SLOW)}'`);
  });

  test('the recovery steps add up, and miss the objective of 60 minutes', () => {
    const steps = [
      'Somebody notices',
      'Somebody decides to restore',
      'Find the right backup and the password',
      '`pg_restore`',
      'Check the data',
      'Move traffic',
    ].map((step) => Number(row(step)[1]));
    const total = steps.reduce((sum, n) => sum + n, 0);
    expect(row('**Down for**')[1]).toBe(`**${String(total)}**`);
    expect(total).toBeGreaterThan(60);
    expect(steps[3]).toBeLessThan(60);
  });

  test('the data lost since the last backup', () => {
    const lost = minutes('18:10') - minutes('02:00');
    expect(LESSON).toContain(
      `you lose ${String(Math.floor(lost / 60))} hours and ${String(lost % 60)} minutes`,
    );
  });

  test('the scenario’s times and orders agree', () => {
    for (const time of ['18:10', '18:19', '18:41']) expect(LESSON).toContain(`**${time}.**`);
    const down = minutes('18:41') - minutes('18:10');
    const missing = PER_SECOND * 60 - (POOL / SLOW) * 60;
    expect(LESSON).toContain(
      `At least ${String(missing)} a minute did not, for ${String(down)} minutes: ${(missing * down).toLocaleString('en-GB')} orders. <Illustrative />`,
    );
    expect(LESSON).toContain(
      `“resolved in ${String(minutes('18:41') - minutes('18:19'))} minutes”`,
    );
    expect(LESSON).toContain(`it was ${String(down)}, against an objective of 10`);
  });

  test('the exercise keeps its prediction and its time limit', () => {
    expect(LESSON).toContain(`at least ${String(300 * 0.95)} orders a minute complete`);
    expect(minutes('10:45') - minutes('10:30')).toBe(15);
    expect(LESSON).toMatch(/for two minutes, or fifteen minutes in all/);
    expect(LESSON).toMatch(/288 orders, above the predicted 285/);
  });

  test('the fault that is added is the fault that is removed', () => {
    expect(LESSON).toContain('toxic add -t latency -a latency=30000 "$proxy"');
    expect(LESSON).toContain('toxic remove -n latency_downstream "$proxy"');
    expect(LESSON).toContain('trap undo EXIT');
  });

  test('the quiz answers follow from their prompts', () => {
    expect(quiz.q2.prompt).toContain('10:00:00 network of old primary cut');
    expect(quiz.q2.prompt).toContain('10:15:50 ticket sales back to normal');
    expect(quiz.q2.modelAnswer).toContain('15 minutes and 50 seconds');
    expect(88412 - 88409).toBe(3);
    expect(quiz.q2.modelAnswer).toContain('three sales, 88410 to 88412');
    expect(quiz.q3.modelAnswer).toContain(`600 + 400 = ${(600 + 400).toLocaleString('en-GB')}`);
    expect(quiz.q3.modelAnswer).toContain(`${(1000 * 1.25).toLocaleString('en-GB')} a minute`);
    expect(quiz.q3.modelAnswer).toContain(`about ${String(1000 * 0.02)} check-ins a minute`);
  });
});
