import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';

// Every sourced figure here was checked against its source in December 2026.

const LESSON = readFileSync(
  new URL(
    '../../content/lessons/application-security/07-supply-chain-security.mdx',
    import.meta.url,
  ),
  'utf8',
);
const literal = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** The table row whose first cell starts with the given text, as trimmed cells. */
function row(start: string): string[] {
  const line = LESSON.split('\n').find((l) => l.startsWith(`| ${start}`)) ?? '';
  return line
    .split('|')
    .slice(1, -1)
    .map((cell) => cell.trim());
}

describe('Security lesson 7 figures', () => {
  test.each([
    [
      'Time before pnpm accepts a new version, by default since pnpm 11',
      '1 day (1,440 minutes)',
      'pnpm-resolution',
    ],
    [
      'From the first malicious TanStack version to the public report, May 2026',
      'About 26 minutes',
      'tanstack-postmortem',
    ],
    [
      'From the first malicious TanStack version until npm had removed the last one',
      'About 4 h 35 min',
      'tanstack-postmortem',
    ],
    ['Share of published CVEs that are seen in use in any 30 days', '1.5% to 3%', 'epss-using'],
    [
      'United States agencies’ deadline for a flaw that is exposed, in KEV and open to automated attack',
      '3 days',
      'bod-26-04',
    ],
  ])('%s', (label, value, source) => {
    expect(LESSON).toMatch(
      new RegExp(
        `label: ${literal(label)}\\n\\s+value: '${literal(value)}'\\n\\s+illustrative: false\\n\\s+sourceId: ${source}\\n`,
      ),
    );
  });

  test('package manager defaults match the npm 12 and pnpm 11 documentation', () => {
    expect(row('Question')).toEqual(['Question', 'npm 12', 'pnpm 11 and 12']);
    const [, npmScripts, pnpmScripts] = row('Do dependencies’ install scripts run?');
    expect(npmScripts).toMatch(/^No\. They are skipped/);
    expect(pnpmScripts).toMatch(/^No\. The install fails/);
    const [, npmWait, pnpmWait] = row('Is there a waiting period?');
    expect(npmWait).toBe('Only if you set `min-release-age`, in **days**');
    expect(pnpmWait).toBe('Yes, one day. `minimumReleaseAge` is in **minutes**');
    expect(LESSON).toMatch(/`trustPolicy: no-downgrade`, which is off by default/);
  });

  test('the CISA rule is the directive of June 2026, not the one of 2021 that it revoked', () => {
    expect(LESSON).toMatch(/url: .*bod-26-04-/);
    expect(LESSON).not.toMatch(/22-01/);
    expect(LESSON).toMatch(/In June 2026 CISA replaced its directive of 2021/);
    expect(LESSON).toMatch(/If the first three are “yes”, agencies have three days/);
  });

  test('the standards are the current versions', () => {
    expect(LESSON).toMatch(/title: 'CVSS v4\.0 User Guide'/);
    expect(LESSON).toMatch(/SLSA, now at version 1\.2/);
    expect(LESSON).toMatch(/title: '2026 Minimum Elements for a Software Bill of Materials/);
  });

  test('the TanStack incident matches the postmortem', () => {
    expect(LESSON).toMatch(
      /On 11 May 2026 an attacker still published 84 malicious versions of 42 packages/,
    );
    expect(LESSON).toMatch(/Within an hour and three quarters, all 84 were marked as deprecated/);
    expect(LESSON).toMatch(/after about four hours and thirty-five minutes/);
  });

  test('event-stream was in place for as long as the lesson says', () => {
    const days = (Date.UTC(2018, 10, 26) - Date.UTC(2018, 8, 9)) / 86_400_000;
    expect(LESSON).toMatch(/arrived on 9 September, and npm was told on 26 November/);
    expect(LESSON).toContain(`lay there for ${String(days)} days`);
  });

  test('sorting the worked example by CVSS alone gives the opposite order', () => {
    const scores = [1, 2, 3, 4].map((n) => Number(row(`**${String(n)}.**`)[1]));
    expect(scores).toHaveLength(4);
    expect(scores).toEqual([...scores].sort((a, b) => a - b));
    expect(new Set(scores).size).toBe(4);
  });
});
