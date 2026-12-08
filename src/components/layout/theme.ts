export type ThemePreference = 'system' | 'light' | 'dark';
export type ResolvedTheme = 'light' | 'dark';

export const THEME_EVENT = 'sda:theme';

export function resolveTheme(pref: ThemePreference, prefersDark: boolean): ResolvedTheme {
  if (pref === 'system') return prefersDark ? 'dark' : 'light';
  return pref;
}

export function nextThemePreference(pref: ThemePreference): ThemePreference {
  if (pref === 'system') return 'light';
  if (pref === 'light') return 'dark';
  return 'system';
}
