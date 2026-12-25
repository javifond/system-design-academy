import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import quiz from '../quizzes/monkey-testing';

// Every sourced figure here was checked against its source in December 2026.

const LESSON = readFileSync(
  new URL('../../content/lessons/security-testing/06-monkey-testing.mdx', import.meta.url),
  'utf8',
);
const fences = (language: string): string[] =>
  [...LESSON.matchAll(new RegExp(`\`\`\`${language}\\n([\\s\\S]*?)\`\`\``, 'g'))].map(
    (match) => match[1] ?? '',
  );
const PROGRAM = fences('ts').join('\n');

/** Runs the lesson's program, with more code after it, and returns what it prints. */
const runProgram = (more = ''): string =>
  execFileSync(
    process.execPath,
    ['--no-warnings', '--input-type=module-typescript', '--eval', PROGRAM + more],
    { encoding: 'utf8' },
  );

/** The table row whose first cell starts with the given text, as trimmed cells. */
function row(start: string): string[] {
  const line = LESSON.split('\n').find((l) => l.startsWith(`| ${start}`)) ?? '';
  return line
    .split('|')
    .slice(1, -1)
    .map((cell) => cell.trim());
}

// The program runs in a process of its own, which can take seconds on a busy machine.
describe('Security testing lesson 6: the program', { timeout: 60_000 }, () => {
  test('prints exactly what the lesson shows', () => {
    expect(runProgram()).toBe(fences('text')[0]);
  });

  test('the figures that the text takes from it', () => {
    const more = `
      const broken = (ms: number) => run('flawed', ms, monkey(4127, 2_000)).failures.length;
      const user = (wild: number) => {
        const { service } = run('fixed', 200, monkey(4127, 10_000, wild));
        return [service.answers[409], service.all.filter((b) => b.state === 'paid').length];
      };
      const repaired = run('fixed', 3_000, monkey(4127, 2_000)).steps;
      const same = night.steps.findIndex((s, i) => JSON.stringify(s) !== JSON.stringify(repaired[i]));
      console.log(JSON.stringify({
        fast: broken(200), slow: broken(3_000), any: user(1), model: user(0), mixed: user(0.1),
        same, minutes: night.steps.at(-1)!.at / 60_000, cancelAfter: few[2]!.at - few[1]!.at,
      }));`;
    const result = JSON.parse(runProgram(more).trim().split('\n').at(-1) ?? '') as {
      minutes: number;
      cancelAfter: number;
    };
    expect(result).toMatchObject({
      fast: 3,
      slow: 37,
      any: [8095, 271],
      model: [468, 1345],
      mixed: [1150, 1241],
      same: 62,
    });
    expect(Math.round(result.minutes)).toBe(65);
    expect((result.cancelAfter / 1000).toFixed(1)).toBe('1.8');
    expect(LESSON).toContain('breaks 3 bookings at 0.2 seconds and 37 at 3 seconds');
    expect(LESSON).toContain('part ways after 62 steps');
    expect(row('Any of six actions').slice(1, 3)).toEqual(['8,095', '271']);
    expect(row('Only what the model allows').slice(1, 3)).toEqual(['468', '1,345']);
    expect(row('The model, but any action').slice(1, 3)).toEqual(['1,150', '1,241']);
    expect(Math.round((1 - 1241 / 1345) * 100)).toBe(8);
  });
});

describe('Security testing lesson 6: figures', () => {
  test('run-0412 has the numbers that lesson 9 also uses', () => {
    expect(LESSON).toContain('Wednesday 14 October 2026, from 02:00 to 02:40, with seed `4127`');
    expect(new Date('2026-10-14T00:00:00Z').getUTCDay()).toBe(3);
    expect((100_000 / (40 * 60)).toFixed(1)).toBe('41.7');
    expect(LESSON).toContain('100,000 requests in 40 minutes, 41.7 a second');
    expect(LESSON).toContain('`payments` answers after 3 seconds instead of 0.2');
    expect(row('`503`')[1]).toBe('1,180');
    expect(row('`500`')[1]).toBe('96');
    expect(row('`200`')[1]).toBe('24');
    expect(1180 + 96 + 24).toBe(1300);
    expect((1300 / 100_000) * 100).toBeCloseTo(1.3);
    expect((24 / 1300) * 100).toBeLessThan(2);
  });

  test('the window between check and use', () => {
    expect(3 / 0.2).toBeCloseTo(15);
    expect(row('0.2 seconds').slice(1)).toEqual([
      `${((0.2 / 60) * 100).toFixed(2)}%`,
      ((0.2 / 60) * 1000).toFixed(0),
    ]);
    expect(row('3 seconds').slice(1)).toEqual([
      `${((3 / 60) * 100).toFixed(0)}%`,
      ((3 / 60) * 1000).toFixed(0),
    ]);
    expect(LESSON).toContain(`24 ÷ 15 = ${(24 / 15).toFixed(1)} cases`);
    // no case at all, when 1.6 are expected on average
    expect(Math.exp(-1.6)).toBeCloseTo(0.2, 2);
    expect(20 ** 5).toBe(3_200_000);
  });

  test('sourced figures and quotations', () => {
    for (const text of [
      'four requests for a ticket and one reset, spread over parallel users, already have 30 correct outcomes',
      'a model of less than 100 lines, for more than 6,000 lines of code',
      '“only 5–6 calls to the API”',
      'had searched there for six weeks',
      '“random yet repeatable”',
      '“should not be a carbon copy of the system”',
      '“can change between the check and the use in a way that invalidates the results of the check”',
      '“will not fix the problem”',
      'In a study of 68 Android apps in 2015',
      'about one trillion hours of processor time',
    ]) {
      expect(LESSON).toContain(text);
    }
  });

  test('a shorter wait or a second look is not presented as a repair', () => {
    expect(row('A time limit of 1 second')[1]).toMatch(/^No\./);
    expect(row('Read the state again')[1]).toMatch(/^No\./);
    expect(LESSON).toContain("WHERE id = $1 AND state = 'reserved'");
  });

  test('the numbers of the quiz', () => {
    expect((8 * 3600) / 2).toBe(14_400);
    expect((200_000 / 1000) * 2).toBe(400);
    const lengths = quiz.q1.options.map((o) => o.text.length);
    const correct = quiz.q1.options.findIndex((o) => o.correct);
    expect(correct).toBe(3);
    expect(lengths[correct]).toBeLessThan(Math.max(...lengths));
    // 40 members for 30 minutes, one step a second; one step in five also waits for the provider
    expect(40 * 30 * 60).toBe(72_000);
    const tuesday = (40 * 30 * 60) / (1 + 0.2 * (4 - 0.2));
    expect(Math.round(tuesday / 100) * 100).toBe(40_900);
    expect(Math.round((1 - 40_900 / 72_000) * 100)).toBe(43);
    expect(7200 + 4090).toBe(11_290);
    expect(quiz.q2.modelAnswer).toContain('0 of 11,290');
    expect(4 / 0.2).toBe(20);
  });
});
