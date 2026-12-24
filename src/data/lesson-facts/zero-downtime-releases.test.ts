import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import quiz from '../quizzes/zero-downtime-releases';

// Every sourced figure here was checked against its source in December 2026, when PostgreSQL 19
// was current. The SQL, and the table “Can I go back here?”, were run against PostgreSQL 19.0.

const LESSON = readFileSync(
  new URL(
    '../../content/lessons/testing-deployment/05-zero-downtime-releases.mdx',
    import.meta.url,
  ),
  'utf8',
);
const literal = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const count = (n: number): string => n.toLocaleString('en-GB');

/** The cells after the first, in the table row that starts with the given text. */
function row(start: string): string[] {
  const line = LESSON.split('\n').find((l) => l.startsWith(`| ${start}`)) ?? '';
  return line
    .split('|')
    .slice(2, -1)
    .map((cell) => cell.trim());
}

/** Minutes since midnight of a time that the scenario prints in bold. */
function clock(time: string): number {
  expect(LESSON).toContain(`**${time}.**`);
  const [hours = 0, minutes = 0] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

describe('Testing and deployment lesson 5 figures', () => {
  test.each([
    [
      'Kubernetes defaults for extra copies and missing copies during a rolling update',
      '25% and 25%',
      'k8s-deployment',
    ],
    [
      'Time that Kubernetes gives a copy to stop before it kills it, by default',
      '30 seconds',
      'k8s-termination',
    ],
    ['Releases that GitLab takes to drop one column', '3', 'gitlab-migrations'],
    [
      'Amazon’s usual pause between preparing for a new format and writing it',
      'A few days',
      'aws-rollback',
    ],
  ])('%s', (label, value, source) => {
    expect(LESSON).toMatch(
      new RegExp(
        `label: ${literal(label)}\\n\\s+value: '${literal(value)}'\\n\\s+illustrative: false\\n\\s+sourceId: ${source}\\n`,
      ),
    );
  });

  test('extra copies round up and missing copies round down', () => {
    const copies = 10;
    expect(copies + Math.ceil(copies * 0.25)).toBe(13);
    expect(copies - Math.floor(copies * 0.25)).toBe(8);
    expect(LESSON).toMatch(/above\*\* the wanted number\. A percentage is rounded up/);
    expect(LESSON).toMatch(/missing\*\*\. A percentage is rounded down/);
    expect(LESSON).toMatch(/never fewer than eight ready, never more than thirteen/);
  });

  test('the sleep is part of the grace period', () => {
    const grace = Number(/terminationGracePeriodSeconds: (\d+)/.exec(LESSON)?.[1]);
    const sleep = Number(/sleep:\n\s+seconds: (\d+)/.exec(LESSON)?.[1]);
    expect(LESSON).toContain(
      `part of the ${String(grace)} seconds. That leaves ${String(grace - sleep)}`,
    );
  });

  test('not-null constraints can be NOT VALID since PostgreSQL 18, not earlier', () => {
    expect(LESSON).toMatch(
      /For not-null, this form is new in PostgreSQL 18 <Cite id="pg-release-18"/,
    );
    expect(LESSON).toContain('-- PostgreSQL 17 and older');
  });

  test('locks: what each change blocks', () => {
    expect(row('Add a column, with no default').slice(0, 2)).toEqual([
      'Reads and writes',
      'An instant',
    ]);
    expect(row('`CREATE INDEX`').slice(0, 2)).toEqual(['Writes', 'The whole build']);
    expect(row('`SET NOT NULL`')[0]).toBe('Reads and writes');
    expect(row('Add a foreign key')[0]).toBe('Writes, in both tables');
    expect(row('Change `integer` to `bigint`')[1]).toBe('While all rows are rewritten');
  });

  test('which versions work after each step, as run against PostgreSQL 19', () => {
    const versions = (step: string): string | undefined => row(step)[0];
    expect(versions('1. Column added')).toBe('1, 2');
    expect(versions('2. Version 2 runs')).toBe('1, 2');
    expect(versions('3. Rows copied')).toBe('1, 2, 3');
    expect(versions('4. Nulls forbidden')).toBe('2, 3');
    expect(versions('5. Version 3 runs')).toBe('2, 3');
    expect(versions('6. Old column may be empty')).toBe('2, 3, 4');
    expect(versions('7. Version 4 runs')).toBe('3, 4');
    expect(versions('8. Old column dropped')).toBe('4');
    expect(row('8. Old column dropped')[1]).toMatch(/^No\./);
  });

  test('the backfill compares values, because a filled column can be out of date', () => {
    expect(LESSON).toMatch(/AND delivery_slot_id IS DISTINCT FROM slot;/);
  });

  test('the scenario’s loss follows from its own times', () => {
    const minutes = clock('18:17') - clock('18:05');
    expect(minutes).toBe(12);
    expect(LESSON).toContain(
      `${String(minutes)} minutes at 300 a minute: ${count(minutes * 300)} orders. <Illustrative />`,
    );
    expect(LESSON).toContain(`value: '${count(minutes * 300)}'`);
    // The new copies need 90 seconds, and the way back starts after 60, so none was ready.
    expect((clock('18:09') - clock('18:08')) * 60).toBeLessThan(90);
  });

  test('the scenario’s backfill adds up', () => {
    const batches = 6_000_000 / 5_000;
    const minutes = (batches * 2) / 60;
    expect(LESSON).toContain(`6,000,000 orders in batches of 5,000 are ${count(batches)} batches`);
    expect(LESSON).toContain(`One every two seconds takes ${String(minutes)} minutes`);
    expect(LESSON).toContain(`pauses for 10 minutes: ${String(minutes + 10)} in all`);
    expect(LESSON).toContain(`value: '${count(batches)} batches, ${String(minutes)} minutes'`);
  });

  test('question 3: the time that is left, the backfill and the way out', () => {
    const { prompt, modelAnswer } = quiz.q3;
    const limit = 2 ** 31 - 1;
    const left = limit - 1_850_000_000;
    expect(prompt).toContain(`ends at ${count(limit)}`);
    expect(modelAnswer).toContain(`= ${count(left)} ids are left`);
    expect(modelAnswer).toContain(`**${String(Math.floor(left / 3_000_000))} days**`);
    expect(modelAnswer).toContain(`${String(12_000 * 0.08)} phones`);
    const batches = 400_000_000 / 5_000;
    expect(modelAnswer).toContain(`= ${count(batches)} batches`);
    expect(Math.round(batches / 3600)).toBe(22);
    expect(modelAnswer).toContain(
      `another ${count(limit + 1)} ids, about ${String(Math.floor((limit + 1) / 3_000_000))} days`,
    );
  });
});
