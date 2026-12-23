import { spawnSync } from 'node:child_process';
import { appendFileSync, mkdirSync, mkdtempSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, beforeEach, expect, vi } from 'vitest';
import type { RangeReport } from './range.ts';

// The base fixture of .agents/kit/harness/SPEC.md: every test gets its own throwaway copy of the
// repository and drives the check through its command line. The case table is spread over several
// test files only so that they run in parallel.

export const CHECK = fileURLToPath(new URL('./check.ts', import.meta.url));

/** Git sets GIT_DIR and friends inside hooks; inherited, they would point these tests at this repo. */
const ENV: NodeJS.ProcessEnv = {
  ...Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith('GIT_'))),
  GIT_CONFIG_GLOBAL: '/dev/null',
  GIT_CONFIG_NOSYSTEM: '1',
};

// Each test starts several processes, which is slow on a busy machine.
vi.setConfig({ testTimeout: 30_000, hookTimeout: 30_000 });

export const CONFIG = {
  schema: 1,
  base: ['main'],
  tests: ['tests/**', '**/*.test.ext'],
  generated: ['**/*.lock'],
  docs: ['**/*.md'],
  surface: ['AGENTS.md', '.agents/**'],
  exempt: [],
  tiers: { skipMaxLines: 40, largeMinLines: 400, splitMinLines: 2000 },
  delta: { fullRunMinLines: 60 },
};

export const invariant = (paths: string[], extra: object = {}): object => ({
  schema: 1,
  status: 'active',
  must: 'It must hold.',
  why: 'Harm otherwise.',
  applies: [{ paths }],
  ...extra,
});

export const TOKEN = '.agents/invariants/auth/token-source.json';
export const tag = (id: string): string => `[inv:${id}]`;
export const numbered = (count: number, word = 'line'): string =>
  Array.from({ length: count }, (_, i) => `${word} ${String(i)}\n`).join('');

export let scratch = '';
let template = '';
export let repo = '';
export let saved = '';

export function run(
  command: string,
  args: readonly string[],
  options: { cwd?: string; input?: string } = {},
) {
  const result = spawnSync(command, args, {
    cwd: options.cwd ?? repo,
    env: ENV,
    encoding: 'utf8',
    ...(options.input === undefined ? {} : { input: options.input }),
  });
  return { status: result.status, stdout: result.stdout, stderr: result.stderr };
}

export function git(...args: string[]): string {
  const result = run('git', args);
  if (result.status !== 0) throw new Error(result.stderr);
  return result.stdout.trim();
}

export const check = (...args: string[]) => run(process.execPath, [CHECK, ...args]);

export function range(...args: string[]): RangeReport {
  const result = check('range', ...args);
  expect(result.stderr).toBe('');
  expect(result.status).toBe(0);
  return JSON.parse(result.stdout) as RangeReport;
}

export function write(path: string, content: string | object): void {
  const target = join(repo, path);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, typeof content === 'string' ? content : JSON.stringify(content, null, 2));
}

export const append = (path: string, text = 'one more line\n'): void => {
  appendFileSync(join(repo, path), text);
};

export function move(from: string, to: string): void {
  mkdirSync(dirname(join(repo, to)), { recursive: true });
  renameSync(join(repo, from), join(repo, to));
}

export const file = (report: RangeReport, path: string) =>
  report.files.find((f) => f.path === path);

export function commit(message: string): void {
  git('add', '-A');
  git('-c', 'user.name=t', '-c', 'user.email=t@example.test', 'commit', '-qm', message);
}

beforeAll(() => {
  scratch = mkdtempSync(join(tmpdir(), 'governance-'));
  template = join(scratch, 'template');
  repo = template;
  mkdirSync(repo);
  git('init', '-q', '-b', 'main');
  for (const path of ['src/auth/session.ext', 'src/auth/login.ext', 'src/pay/charge.ext']) {
    write(path, numbered(20, path));
  }
  write('src/ui/list.ext', numbered(20, '  item'));
  write('docs/guide.md', numbered(10, 'guide'));
  write('tests/session.test.ext', `test ${tag('AUTH-token-source')}\n`);
  write(TOKEN, invariant(['src/auth/**']));
  write('.agents/invariants/pay/idempotent-charge.json', invariant(['src/pay/**']));
  write(
    '.agents/invariants/auth/old-cookie.json',
    invariant(['src/auth/**'], { status: 'retired' }),
  );
  write('.agents/kit.config.json', CONFIG);
  commit('base');
});

let count = 0;
beforeEach(() => {
  count += 1;
  repo = join(scratch, `repo-${String(count)}`);
  saved = join(scratch, `saved-${String(count)}`);
  run('cp', ['-R', template, repo], { cwd: scratch });
});

afterAll(() => {
  rmSync(scratch, { recursive: true, force: true });
});

/** Case 21's first half: edit list.ext and save the slice. */
export function saveSlice(): string {
  append('src/ui/list.ext');
  range('--patch-out', saved);
  return join(saved, 'slice.patch');
}
