import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, test } from 'vitest';
import {
  CHECK,
  TOKEN,
  numbered,
  scratch,
  repo,
  saved,
  run,
  git,
  check,
  CONFIG,
  range,
  write,
  append,
} from './fixture.ts';
import type { RangeReport } from './range.ts';

describe('beyond the case table', () => {
  test('--version prints the spec version; a usage error exits 2', () => {
    expect(check('--version').stdout).toBe('1\n');
    for (const args of [
      [],
      ['nope'],
      ['range', '--nope'],
      ['range', '--since'],
      ['range', 'a', 'b'],
    ])
      expect(check(...args).status, args.join(' ')).toBe(2);
    const hook = check('hook');
    expect(hook.status).toBe(0);
    expect(hook.stdout).toMatch(/^governance check could not run: /);
  });

  test('hook --payload reads the edited path and wraps the line for Claude Code', () => {
    const hook = (path: string) =>
      run(process.execPath, [CHECK, 'hook', '--payload'], {
        cwd: scratch,
        input: JSON.stringify({ tool_input: { file_path: path } }),
      });
    const context = (stdout: string): string => {
      const { hookSpecificOutput: out } = JSON.parse(stdout) as {
        hookSpecificOutput: { hookEventName: string; additionalContext: string };
      };
      expect(out.hookEventName).toBe('PostToolUse');
      return out.additionalContext;
    };
    expect(context(hook(join(repo, 'src/auth/session.ext')).stdout)).toMatch(
      /^governed by AUTH-token-source: /,
    );
    expect(hook(join(repo, 'docs/guide.md')).stdout).toBe('');
    expect(hook(join(scratch, 'elsewhere.ext')).stdout).toBe('');
    write(TOKEN, '{ nope');
    const broken = hook(join(repo, 'src/auth/session.ext'));
    expect(context(broken.stdout)).toMatch(/^governance check could not run: /);
    expect(broken.status).toBe(0);
  });

  test('a change cannot loosen the thresholds it is judged by', () => {
    write('.agents/kit.config.json', { ...CONFIG, surface: [], tests: [], exempt: ['**'] });
    append('src/auth/session.ext');
    const report = range();
    expect(report.tier).toBe('T2');
    expect(report.reasons).toContain('surface: .agents/kit.config.json');
    expect(report.reasons).toContain('governed: src/auth/session.ext');
  });

  test('without a config at the merge-base, the one on disk is used and said so', () => {
    git('rm', '-rq', '--cached', '.agents');
    git('-c', 'user.name=t', '-c', 'user.email=t@example.test', 'commit', '-qm', 'no kit');
    expect(range().reasons.at(-1)).toBe('config-from-head');
  });

  test('diff.patch leaves out generated files; slice.patch keeps them', () => {
    append('src/ui/list.ext');
    write('deps.lock', numbered(3));
    range('--patch-out', saved);
    expect(readFileSync(join(saved, 'slice.patch'), 'utf8')).toContain('deps.lock');
    const diff = readFileSync(join(saved, 'diff.patch'), 'utf8');
    expect(diff).toContain('src/ui/list.ext');
    expect(diff).not.toContain('deps.lock');
  });

  test('odd paths, content that looks like a header, and a lost final newline', () => {
    const odd = 'src/ui/a "quoted" é file.ext';
    write(odd, '-- a dashed line\n+++ b/x\n');
    range('--patch-out', saved);
    const patch = join(saved, 'slice.patch');
    expect(range('--since', patch).delta?.class).toBe('identical');
    write(odd, '-- a dashed line\n+++ b/x');
    expect(range('--since', patch).delta).toMatchObject({ class: 'small', files: [odd] });
  });

  test('a governed edit undone since the saved slice still counts as governed', () => {
    append('src/auth/session.ext');
    range('--patch-out', saved);
    git('checkout', '--', 'src/auth/session.ext');
    expect(range('--since', join(saved, 'slice.patch')).delta?.class).toBe('governed');
  });

  test('a nested root’s files belong to it, not to the outer root', () => {
    write('pkg/.agents/kit.config.json', { ...CONFIG, base: ['main'] });
    write('pkg/src/auth/x.ext', 'x\n');
    append('src/ui/list.ext');
    expect(range().files.map((f) => f.path)).toEqual(['src/ui/list.ext']);
    const inner = JSON.parse(
      run(process.execPath, [CHECK, 'range'], { cwd: join(repo, 'pkg/src') }).stdout,
    ) as RangeReport;
    expect(inner.files.map((f) => f.path)).toEqual(['.agents/kit.config.json', 'src/auth/x.ext']);
  });

  test('range leaves no objects or files behind', () => {
    append('src/ui/list.ext', 'never stored\n');
    const before = git('count-objects', '-v');
    range();
    expect(git('count-objects', '-v')).toBe(before);
    expect(existsSync(saved)).toBe(false);
  });
});
