import { describe, expect, test } from 'vitest';
import { invariant, TOKEN, numbered, check, range, write, append, file } from './fixture.ts';

describe('spec cases 11-20', () => {
  test('11: a narrowed scope with an edit to a file it dropped', () => {
    write(TOKEN, invariant(['src/auth/session.*']));
    append('src/auth/login.ext');
    const report = range();
    expect(report.invariants.scopeEdits).toEqual([{ id: 'AUTH-token-source', gained: 0, lost: 1 }]);
    expect(file(report, 'src/auth/login.ext')).toMatchObject({
      governedBy: [],
      wasGovernedBy: ['AUTH-token-source'],
    });
    expect(report.leftGovernance.map((f) => f.path)).toEqual(['src/auth/login.ext']);
  });

  test('12: a new invariant that governs nothing', () => {
    write('.agents/invariants/none/such.json', invariant(['src/nothing/**']));
    const { invariants } = range();
    expect(invariants.orphans).toEqual(['NONE-such']);
    expect(invariants.unproven).toContain('NONE-such');
    expect(invariants.ruleEdits).toEqual([{ id: 'NONE-such', change: 'added' }]);
  });

  test('13: a retired invariant', () => {
    write(TOKEN, invariant(['src/auth/**'], { status: 'retired' }));
    const report = range();
    expect(report.invariants.ruleEdits).toEqual([{ id: 'AUTH-token-source', change: 'status' }]);
    expect(report.invariants.unknownTags).toEqual([
      { path: 'tests/session.test.ext', id: 'AUTH-token-source' },
    ]);
    expect(report.tier).toBe('T2');
  });

  test('14: a large generated file', () => {
    write('deps.lock', numbered(5000));
    expect(range()).toMatchObject({ lines: 0, tier: 'skip', reasons: ['generated-only'] });
  });

  test('15: a change to split', () => {
    write('src/ui/big.ext', numbered(2000));
    expect(range()).toMatchObject({ tier: 'split', reasons: ['split: 2000'] });
  });

  test('16: an unresolvable base', () => {
    const result = check('range', 'no-such-ref');
    expect(result.status).toBe(1);
    expect(result.stderr).toMatch(/no-such-ref/);
    expect(result.stdout).toBe('');
  });

  test('17: an invalid invariant file', () => {
    write(TOKEN, '{ nope');
    expect(check('range').status).toBe(1);
    for (const args of [['hook', 'src/auth/session.ext'], ['staged']]) {
      const result = check(...args);
      expect(result.stdout).toMatch(/^governance check could not run: .+\n$/);
      expect(result.status).toBe(0);
    }
  });

  test('18: hook mode', () => {
    const governed = check('hook', 'src/auth/session.ext');
    expect(governed.stdout).toBe(
      'governed by AUTH-token-source: read their statements in .agents/invariants/ before changing behaviour\n',
    );
    const free = check('hook', 'docs/guide.md');
    expect(free).toEqual({ status: 0, stdout: '', stderr: '' });
  });

  test('19: scope by content', () => {
    write('.agents/invariants/api/public.json', {
      ...invariant([]),
      applies: [{ paths: ['src/**'], contains: ['@public'] }],
    });
    append('src/ui/list.ext', '@public\n');
    append('src/pay/charge.ext');
    const report = range();
    expect(file(report, 'src/ui/list.ext')?.governedBy).toEqual(['API-public']);
    expect(file(report, 'src/pay/charge.ext')?.governedBy).toEqual(['PAY-idempotent-charge']);
  });

  test('20: scope with an exclusion', () => {
    write(TOKEN, invariant(['src/auth/**', '!src/auth/login.ext']));
    append('src/auth/login.ext');
    const report = range();
    expect(file(report, 'src/auth/login.ext')?.governedBy).toEqual([]);
    expect(report.leftGovernance.map((f) => f.path)).toEqual(['src/auth/login.ext']);
  });
});
