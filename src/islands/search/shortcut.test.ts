import { describe, expect, test } from 'vitest';
import { isSearchShortcut } from './shortcut';

const key = (
  k: string,
  mods: Partial<{ metaKey: boolean; ctrlKey: boolean; altKey: boolean }> = {},
) => ({
  key: k,
  metaKey: false,
  ctrlKey: false,
  altKey: false,
  ...mods,
});

describe('isSearchShortcut', () => {
  test('Meta+K opens search', () => {
    expect(isSearchShortcut(key('k', { metaKey: true }))).toBe(true);
  });
  test('Ctrl+K opens search, either case', () => {
    expect(isSearchShortcut(key('K', { ctrlKey: true }))).toBe(true);
  });
  test('K alone does not', () => {
    expect(isSearchShortcut(key('k'))).toBe(false);
  });
  test('Alt blocks it (Ctrl+Alt+K is a different shortcut)', () => {
    expect(isSearchShortcut(key('k', { ctrlKey: true, altKey: true }))).toBe(false);
  });
  test('other keys with Meta do not', () => {
    expect(isSearchShortcut(key('j', { metaKey: true }))).toBe(false);
  });
});
