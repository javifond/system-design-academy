import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import quiz from '../quizzes/ai-security-testers';

// Every sourced figure here was checked against its source in December 2026.

const LESSON = readFileSync(
  new URL('../../content/lessons/security-testing/07-ai-security-testers.mdx', import.meta.url),
  'utf8',
);
const literal = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** The trimmed cells of the table row that contains the given text. */
function row(text: string): string[] {
  const line = LESSON.split('\n').find((l) => l.startsWith('|') && l.includes(text)) ?? '';
  return line
    .split('|')
    .slice(1, -1)
    .map((cell) => cell.trim());
}

const clock = (minutes: number): string =>
  `${String(Math.floor(minutes / 60))} h ${String(minutes % 60)} min`;

describe('Security testing lesson 7 figures', () => {
  test.each([
    [
      'Security reports to curl that were confirmed, from the start of 2025, as told in January 2026',
      'Below 5%',
      'curl-bounty',
    ],
    [
      'Vulnerabilities that curl confirmed among 45 claimed by one AI scanner, November 2026',
      '5',
      'curl-scanner',
    ],
    [
      'Planted flaws that seven systems found together in the AI Cyber Challenge, August 2025',
      '54 of 63',
      'aixcc-results',
    ],
    [
      'CTF tasks that one agent design solved at least once in three runs, and in all three, 2026',
      '19 and 16 of 30',
      'ctf-second-look',
    ],
  ])('%s', (label, value, source) => {
    expect(LESSON).toMatch(
      new RegExp(
        `label: ${literal(label)}\\n\\s+value: '${literal(value)}'\\n\\s+illustrative: false\\n\\s+sourceId: ${source}\\n`,
      ),
    );
  });

  test('the contest had 63 planted flaws, not the 70 of the first announcement', () => {
    const contest = row('54 of 63').join(' ');
    expect(contest).toContain('43 patched, about $152 a task');
    expect(LESSON).not.toMatch(/\b70 (planted|synthetic|flaws)/);
  });

  test('82% belongs to the dearer variant of the agent, not to the one at $18', () => {
    const study = row('9 valid flaws').join(' ');
    expect(study).toContain('82% were valid in the variant that cost $59 an hour');
    expect(study).toContain('The one at $18 also sent 11, and 55% were valid');
    expect(Math.round((9 / 11) * 100)).toBe(82);
    expect(Math.round((6 / 11) * 100)).toBe(55);
  });

  test('the CTF study: solved once against solved every time', () => {
    const study = row('19 of 30 CTF tasks').join(' ');
    expect(study).toContain('The best design solved 16 in all three, the simplest 12');
  });

  test('all 45 claims about curl are accounted for', () => {
    const claims = row('45 vulnerabilities claimed').join(' ');
    expect(claims).toContain('5 confirmed');
    expect(claims).toContain('36 were ordinary bugs, 3 were not even that, and 1 was');
    expect(5 + 36 + 3 + 1).toBe(45);
  });

  test('the simulated network had nobody watching, and no safeguards on the models', () => {
    const range = row('Two models got through').join(' ');
    expect(range).toContain('safeguards turned off');
    expect(range).toContain('do not show if models could avoid detection');
  });

  test('curl’s story is told to its later part, not only to the fall below 5%', () => {
    expect(LESSON).toContain('back at 15 to 16% with about twice as many reports');
    expect((1 / 0.15).toFixed(1)).toBe('6.7');
    expect(1 / 0.05).toBe(20);
    expect(LESSON).toContain('at most 6.7 hours, and then more than 20');
  });

  test('chance, repeats and clean starts', () => {
    expect(1 / 0.1 ** 5).toBeCloseTo(100_000);
    expect(LESSON).toContain('happens once in 100,000');
    expect(Math.round(0.5 ** 5 * 100)).toBe(3);
    expect(LESSON).toContain('passes five of five only 3% of the time');
    const requests = 23 * 5 * 2;
    expect(LESSON).toContain(`5 repeats × 2 accounts = **${String(requests)}**`);
    expect(Math.round((requests * 20) / 60)).toBe(77);
    expect(LESSON).toContain('they take 77 minutes');
  });

  test('all 23 candidates are accounted for, and four flaws remain', () => {
    const groups = [
      '| Finding   ',
      'Not repeated: misread',
      'Not repeated: own doing',
      'Not repeated: allowed',
      'No oracle, so nothing',
    ].map((name) => Number(row(name)[1]));
    expect(groups).toEqual([10, 5, 3, 3, 2]);
    expect(groups.reduce((a, b) => a + b, 0)).toBe(23);
    const flaws = [
      'Any member can see',
      'Support receives',
      'A link to a receipt',
      '“Forgotten password” answers',
    ].map((name) => Number(row(name)[1]));
    expect(flaws.reduce((a, b) => a + b, 0)).toBe(10);
    expect(10 - flaws.length).toBe(6);
    expect(LESSON).toContain('so six are duplicates');
  });

  test('the hours with and without the gate', () => {
    const without = 23 * 45;
    const withGate = 10 * 20 + 2 * 45 + 3 * 45;
    expect(clock(without)).toBe('17 h 15 min');
    expect(clock(withGate)).toBe('7 h 5 min');
    expect(row('**Total**')).toEqual([
      '**Total**',
      '**17 h 15 min**',
      '**Total**',
      '**7 h 5 min**',
    ]);
    expect(LESSON).toContain(`value: '${clock(without)} and ${clock(withGate)}'`);
    expect(LESSON).toContain(`${clock((23 - 10) * 45)} would have gone on 13 candidates`);
    // 15 hours for the oracles: dearer after one night, cheaper after two
    expect(15 * 60 + withGate).toBeGreaterThan(without);
    expect(15 * 60 + 2 * withGate).toBeLessThan(2 * without);
    expect(41_000).toBeLessThan(60_000);
    expect(60_000 / (5 * 3600)).toBeLessThan(50);
  });

  test('the flaws of lessons 4 and 6 are not used again', () => {
    expect(LESSON).not.toMatch(/free cancellation|export route|run-0412/);
  });
});

describe('Security testing lesson 7 quiz', () => {
  test('question 1: the money, and A is right without being the longest', () => {
    expect(24_000 - 12 * 1_500).toBe(6_000);
    expect(3 * 1_500).toBe(4_500);
    const right = quiz.q1.options.find((o) => o.correct);
    expect(right?.id).toBe('A');
    const longest = Math.max(...quiz.q1.options.map((o) => o.text.length));
    expect(right?.text.length).toBeLessThan(longest);
  });

  test('question 2: the requests that never reached staging', () => {
    const counted = 48 * 5 * 2;
    expect(quiz.q2.prompt).toMatch(
      new RegExp(`counted by the validator\\s+400\\s+${String(counted)}`),
    );
    expect(quiz.q2.modelAnswer).toContain(`So ${String(counted - 48)} answers never came`);
    expect(Math.round(46 * 0.2)).toBe(9);
    expect(quiz.q2.modelAnswer).toContain('about nine to be real');
  });

  test('question 3: the hours', () => {
    expect((30 * 5 * 40) / 60).toBe(100);
    expect((3 * 5 * 40) / 60).toBe(10);
    expect((3 * 3 * 40) / 60).toBe(6);
    expect((40 / 0.1 / 60).toFixed(1)).toBe('6.7');
    expect(quiz.q3.modelAnswer).toContain('**100 hours a week**');
    expect(quiz.q3.modelAnswer).toContain('9 × 40 minutes = 6 hours');
  });

  test.each([quiz.q2, quiz.q3])('ten points for each open question', (question) => {
    expect(question.rubric.reduce((sum, item) => sum + item.points, 0)).toBe(10);
  });
});
