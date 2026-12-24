import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';

// Every sourced figure here was checked against its source in December 2026.

const LESSON = readFileSync(
  new URL('../../content/lessons/application-security/01-threat-modelling.mdx', import.meta.url),
  'utf8',
);
const literal = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** The ticks of one row of the STRIDE-per-element table, as letters. */
function threatsFor(element: string): string {
  const row = new RegExp(`^\\| ${element} +((?:\\| +✓? *){6})\\|$`, 'm').exec(LESSON)?.[1] ?? '';
  const cells = row.split('|').slice(1);
  return 'STRIDE'
    .split('')
    .filter((_, i) => cells[i]?.includes('✓'))
    .join('');
}

describe('Security lesson 1 figures', () => {
  test.each([
    ['Position of “Insecure Design” in the OWASP Top 10 for 2025 (4 in 2021)', '6'],
    ['Kinds of STRIDE threat to check for a process', '6'],
    ['Kinds of STRIDE threat to check for a data flow or a data store', '3'],
    [
      'How often GitHub suggested reviewing a feature’s threat model, in 2020',
      'Every couple of months to once a year',
    ],
  ])('%s', (label, value) => {
    expect(LESSON).toMatch(new RegExp(`label: ${literal(label)}\\n\\s+value: '${literal(value)}'`));
  });

  test('STRIDE per element matches the 2006 Microsoft article', () => {
    expect(threatsFor('Outside party')).toBe('SR');
    expect(threatsFor('Process')).toBe('STRIDE');
    expect(threatsFor('Data store')).toBe('TID');
    expect(threatsFor('Data flow')).toBe('TID');
  });

  test('the scenario lists as many fixes as it says', () => {
    expect(LESSON).toMatch(/find 14 threats and fix six before launch\. <Illustrative \/>/);
    expect(LESSON.match(/^\| \d +\|/gm)).toHaveLength(6);
  });
});
