// Renders public/icons/icon.svg to the PNG icons the web manifest and iOS need, with the Chromium
// that Playwright already installs (no image library). Run once after changing the SVG:
//   node scripts/make-icons.ts
import { chromium } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ICONS = new URL('../public/icons/', import.meta.url);
const SIZES: readonly [file: string, size: number][] = [
  ['icon-192.png', 192],
  ['icon-512.png', 512],
  ['apple-touch-icon.png', 180],
];

const svg = readFileSync(new URL('icon.svg', ICONS), 'utf8');
const browser = await chromium.launch();
const page = await browser.newPage({ deviceScaleFactor: 1 });
for (const [file, size] of SIZES) {
  await page.setViewportSize({ width: size, height: size });
  const px = `${String(size)}px`;
  await page.setContent(
    `<style>html,body{margin:0}svg{display:block;width:${px};height:${px}}</style>${svg}`,
  );
  await page.screenshot({ path: fileURLToPath(new URL(file, ICONS)) });
  console.log(`wrote public/icons/${file}`);
}
await browser.close();
