import { $state, initProgress, updateSettings } from '../../lib/progress';
import { THEME_EVENT, nextThemePreference, resolveTheme, type ThemePreference } from './theme';

initProgress();
const media = window.matchMedia('(prefers-color-scheme: dark)');

function apply(pref: ThemePreference): void {
  const root = document.documentElement;
  const resolved = resolveTheme(pref, media.matches);
  const changed = root.dataset['theme'] !== resolved;
  root.dataset['theme'] = resolved;
  root.dataset['themePref'] = pref;
  const next = nextThemePreference(pref);
  for (const button of document.querySelectorAll<HTMLButtonElement>('[data-theme-toggle]')) {
    button.setAttribute('aria-label', `Theme: ${pref}. Switch to ${next}`);
    button.title = `Theme: ${pref} (switch to ${next})`;
  }
  if (changed)
    document.dispatchEvent(new CustomEvent(THEME_EVENT, { detail: { theme: resolved } }));
}

$state.subscribe((state) => {
  apply(state.settings.theme);
});
media.addEventListener('change', () => {
  apply($state.get().settings.theme);
});
document.addEventListener('click', (event) => {
  if (!(event.target instanceof Element) || !event.target.closest('[data-theme-toggle]')) return;
  updateSettings({ theme: nextThemePreference($state.get().settings.theme) });
});
