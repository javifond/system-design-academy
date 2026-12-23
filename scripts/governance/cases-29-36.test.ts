import { rmSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, test } from 'vitest';
import {
  CONFIG,
  invariant,
  TOKEN,
  numbered,
  repo,
  git,
  check,
  range,
  write,
  append,
  file,
  commit,
  saveSlice,
} from './fixture.ts';

describe('spec cases 29-36', () => {
  test('29: a missing decision record', () => {
    write(TOKEN, invariant(['src/auth/**'], { record: '.agents/decisions/0001-none.md' }));
    const { invariants } = range();
    expect(invariants.brokenRecords).toEqual(['AUTH-token-source']);
    expect(invariants.ruleEdits).toEqual([{ id: 'AUTH-token-source', change: 'other' }]);
  });

  test('30: a base config without tiers', () => {
    write('.agents/kit.config.json', { ...CONFIG, tiers: undefined });
    commit('broken config');
    write('.agents/kit.config.json', CONFIG);
    const result = check('range');
    expect(result.status).toBe(1);
    expect(result.stderr).toMatch(/tiers/);
  });

  test('31: a new file arriving with a narrowed scope', () => {
    write('src/auth/extra.ext', 'extra\n');
    write(TOKEN, invariant(['src/auth/session.*']));
    const report = range();
    expect(file(report, 'src/auth/extra.ext')?.wasGovernedBy).toEqual(['AUTH-token-source']);
    expect(report.tier).toBe('T2');
    expect(report.reasons).toContain('governed: src/auth/extra.ext');
  });

  test('32: a deleted governed file', () => {
    rmSync(join(repo, 'src/auth/login.ext'));
    const report = range();
    expect(report.leftGovernance).toEqual([
      { path: 'src/auth/login.ext', ids: ['AUTH-token-source'], deleted: true },
    ]);
    expect(file(report, 'src/auth/login.ext')).toMatchObject({ status: 'deleted', governedBy: [] });
  });

  test('33: staged mode', () => {
    append('src/auth/session.ext');
    git('add', 'src/auth/session.ext');
    append('src/pay/charge.ext');
    const result = check('staged');
    expect(result.stdout).toBe('governed:\n  src/auth/session.ext: AUTH-token-source\n');
    expect(result.status).toBe(0);
  });

  test('34: a generated file since', () => {
    const patch = saveSlice();
    write('deps.lock', numbered(100));
    expect(range('--since', patch).delta).toMatchObject({ class: 'generated', lines: 0 });
  });

  test('35: many lines since', () => {
    const patch = saveSlice();
    append('src/ui/list.ext', numbered(60, 'extra'));
    expect(range('--since', patch).delta).toMatchObject({ class: 'outside', lines: 60 });
  });

  test('36: --root without a config', () => {
    const result = check('range', '--root', join(repo, 'src'));
    expect(result.status).toBe(1);
    expect(result.stdout).toBe('');
  });
});
