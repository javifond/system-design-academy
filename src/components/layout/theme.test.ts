import { expect, test } from 'vitest';
import { nextThemePreference, resolveTheme } from './theme';

test('resolveTheme follows the system preference only for "system"', () => {
  expect(resolveTheme('system', true)).toBe('dark');
  expect(resolveTheme('system', false)).toBe('light');
  expect(resolveTheme('light', true)).toBe('light');
  expect(resolveTheme('dark', false)).toBe('dark');
});

test('nextThemePreference cycles system → light → dark → system', () => {
  expect(nextThemePreference('system')).toBe('light');
  expect(nextThemePreference('light')).toBe('dark');
  expect(nextThemePreference('dark')).toBe('system');
});
