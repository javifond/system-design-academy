import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';

const css = readFileSync(new URL('./tokens.css', import.meta.url), 'utf8');

/** Token values per theme block: the first block is light, the [data-theme='dark'] block is dark. */
function tokens(theme: 'light' | 'dark'): Record<string, string> {
  const blocks = css.split(/\[data-theme=['"]dark['"]\]/);
  const block = theme === 'light' ? blocks[0] : blocks[1];
  const out: Record<string, string> = {};
  for (const match of (block ?? '').matchAll(/(--[\w-]+):\s*(#[0-9a-fA-F]{6})\s*;/g)) {
    const [, name, value] = match;
    if (name && value && !(name in out)) out[name] = value;
  }
  return out;
}

function luminance(hex: string): number {
  const channel = (i: number) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

describe('colour tokens', () => {
  for (const theme of ['light', 'dark'] as const) {
    test(`${theme}: text on danger buttons meets WCAG AA (4.5:1)`, () => {
      const t = tokens(theme);
      expect(t['--danger-fg'], 'missing --danger-fg').toBeDefined();
      expect(
        contrast(t['--danger-fg'] ?? '#000000', t['--danger'] ?? '#000000'),
      ).toBeGreaterThanOrEqual(4.5);
    });
  }
});
