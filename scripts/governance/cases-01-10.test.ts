import { describe, expect, test } from 'vitest';
import { invariant, TOKEN, tag, check, range, write, append, move, file } from './fixture.ts';

describe('spec cases 1-10', () => {
  test('1: no change', () => {
    const report = range();
    expect(report).toMatchObject({ spec: 1, base: 'main', files: [], tier: 'skip' });
    expect(report.reasons).toEqual(['no-changes']);
    expect(report.invariants.unproven).toEqual(['PAY-idempotent-charge']);
    const strict = check('range', '--strict');
    expect(strict.status).toBe(3);
    expect(JSON.parse(strict.stdout)).toEqual(report);
  });

  test('2: docs only', () => {
    append('docs/guide.md');
    expect(range()).toMatchObject({ tier: 'skip', reasons: ['docs-only'] });
  });

  test('3: an ungoverned file', () => {
    append('src/ui/list.ext');
    expect(range()).toMatchObject({ tier: 'T1', reasons: ['default'], coverage: [], lines: 1 });
  });

  test('4: a governed fix with its tagged test', () => {
    append('src/auth/session.ext');
    append('tests/session.test.ext');
    const report = range();
    expect(report.tier).toBe('T2');
    expect(report.reasons).toEqual([
      'governed: src/auth/session.ext',
      'tagged-test: tests/session.test.ext',
    ]);
    expect(report.coverage).toEqual([
      {
        path: 'src/auth/session.ext',
        ids: ['AUTH-token-source'],
        taggedInDiff: ['AUTH-token-source'],
      },
    ]);
    expect(report.invariants.ruleEdits).toEqual([]);
    expect(report.invariants.scopeEdits).toEqual([]);
  });

  test('5: a new governed file without a test', () => {
    write('src/auth/reset.ext', 'reset\n');
    const report = range();
    expect(report.tier).toBe('T2');
    expect(report.coverage).toEqual([
      { path: 'src/auth/reset.ext', ids: ['AUTH-token-source'], taggedInDiff: [] },
    ]);
    expect(file(report, 'src/auth/reset.ext')?.status).toBe('added');
  });

  test('6: a removed tag', () => {
    write('tests/session.test.ext', 'test\n');
    const report = range();
    expect(report.invariants.unproven).toEqual(['AUTH-token-source', 'PAY-idempotent-charge']);
    expect(report.taggedTestsChanged).toEqual([
      { path: 'tests/session.test.ext', ids: ['AUTH-token-source'] },
    ]);
  });

  test('7: tags of a retired and of a missing invariant', () => {
    write('tests/more.test.ext', `${tag('AUTH-old-cookie')} ${tag('AUTH-nope')}\n`);
    expect(range().invariants.unknownTags).toEqual([
      { path: 'tests/more.test.ext', id: 'AUTH-nope' },
      { path: 'tests/more.test.ext', id: 'AUTH-old-cookie' },
    ]);
  });

  test('8: a longer id is another id', () => {
    write('tests/session.test.ext', `${tag('AUTH-token-source-v2')}\n`);
    const { invariants } = range();
    expect(invariants.unproven).toContain('AUTH-token-source');
    expect(invariants.unknownTags).toEqual([
      { path: 'tests/session.test.ext', id: 'AUTH-token-source-v2' },
    ]);
  });

  test('9: a governed file renamed out of scope', () => {
    move('src/auth/login.ext', 'src/web/login.ext');
    const report = range();
    expect(file(report, 'src/web/login.ext')?.status).toBe('renamed');
    expect(report.leftGovernance).toEqual([
      { path: 'src/web/login.ext', ids: ['AUTH-token-source'], deleted: false },
    ]);
    expect(report.tier).toBe('T2');
  });

  test('10: a changed statement', () => {
    write(TOKEN, invariant(['src/auth/**'], { must: 'Something else.' }));
    const report = range();
    expect(report.invariants.ruleEdits).toEqual([{ id: 'AUTH-token-source', change: 'must' }]);
    expect(report.reasons).toEqual([`invariant: ${TOKEN}`, `surface: ${TOKEN}`]);
  });
});
