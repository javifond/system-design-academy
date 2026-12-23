import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, test } from 'vitest';
import { append, git, range, repo, saveSlice, tag, write } from './fixture.ts';

describe('spec cases 21-28', () => {
  test('21: nothing changed since', () => {
    const patch = saveSlice();
    expect(range('--since', patch).delta).toEqual({ class: 'identical', lines: 0, files: [] });
  });

  test('22: one line re-indented since', () => {
    const patch = saveSlice();
    const path = join(repo, 'src/ui/list.ext');
    writeFileSync(path, readFileSync(path, 'utf8').replace('  item 3\n', '    item 3\n'));
    expect(range('--since', patch).delta).toEqual({
      class: 'small',
      lines: 2,
      files: ['src/ui/list.ext'],
    });
  });

  test('23: a file outside the saved slice', () => {
    const patch = saveSlice();
    append('docs/guide.md');
    expect(range('--since', patch).delta?.class).toBe('outside');
  });

  test('24: a governed file since', () => {
    const patch = saveSlice();
    append('src/auth/session.ext');
    expect(range('--since', patch).delta?.class).toBe('governed');
  });

  test('25: the index is untouched and the tree is that of HEAD', () => {
    const index = join(repo, '.git/index');
    const before = readFileSync(index);
    const report = range();
    expect(readFileSync(index).equals(before)).toBe(true);
    expect(report.tree).toBe(git('rev-parse', 'HEAD^{tree}'));
    expect(report.mergeBase).toBe(git('rev-parse', 'HEAD'));
  });

  test('26: an empty governed file since', () => {
    const patch = saveSlice();
    write('src/auth/new.ext', '');
    expect(range('--since', patch).delta).toMatchObject({
      class: 'governed',
      files: ['src/auth/new.ext'],
    });
  });

  test('27: text that only looks like a tag', () => {
    append('tests/session.test.ext', '[A-z0-9] [AUTH-token-source]\n');
    const { invariants } = range();
    expect(invariants.unknownTags).toEqual([]);
    expect(invariants.unproven).toEqual(['PAY-idempotent-charge']);
  });

  test('28: tests on the governance surface are not scanned', () => {
    write('.agents/own.test.ext', tag('AUTH-nope'));
    expect(range().invariants.unknownTags).toEqual([]);
  });
});
