/**
 * Shiki themes for every code block (Markdown fences and the Lesson 25 exercises), rendered with
 * `defaultColor: false` so CSS picks the palette that matches the site theme. Chosen for contrast:
 * every token colour these themes give TypeScript, SQL and shell code is at least 4.5:1 on
 * `--surface` in its theme (the default GitHub themes' comments are 3:1).
 */
export const CODE_THEMES = {
  light: 'github-light-high-contrast',
  dark: 'github-dark-default',
} as const;
