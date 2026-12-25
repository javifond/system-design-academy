// Draws the pictures that link previews show, public/og/default.png and one for each course, with
// the Chromium that Playwright already installs. Run after adding a course or changing a title:
//   node scripts/make-og.ts
import { chromium } from '@playwright/test';
import { mkdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { COURSES } from '../src/data/curriculum.ts';

const OUT = new URL('../public/og/', import.meta.url);
const icon = readFileSync(new URL('../public/icons/icon.svg', import.meta.url), 'utf8');
const font = (weight: number): string => {
  const file = new URL(
    `../node_modules/@fontsource/ibm-plex-sans/files/ibm-plex-sans-latin-${String(weight)}-normal.woff2`,
    import.meta.url,
  );
  return `@font-face{font-family:Plex;font-weight:${String(weight)};src:url(data:font/woff2;base64,${readFileSync(file).toString('base64')})}`;
};
const escapeHtml = (text: string): string => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;');

const cards = [
  {
    file: 'default',
    title: 'System design courses and interview prep',
    lines: ['Lessons with primary sources', 'Quizzes, flashcards, mock interviews'],
  },
  ...COURSES.map((course) => ({
    file: course.slug,
    title: course.title,
    lines: course.weeks.map((week) => week.title),
  })),
];

mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({
  viewport: { width: 1200, height: 630 },
  deviceScaleFactor: 1,
});
for (const { file, title, lines } of cards) {
  // The site's own line-and-station motif: one stop for each week of the course.
  const stops = lines.map((line) => `<li><i></i>${escapeHtml(line)}</li>`).join('');
  await page.setContent(`<style>
    ${font(400)}${font(600)}
    *{box-sizing:border-box;margin:0;padding:0}
    body{width:1200px;height:630px;padding:72px 80px;background:#0e131a;color:#f2f5f9;
      font-family:Plex;display:flex;flex-direction:column}
    header{display:flex;align-items:center;gap:20px;font-size:32px;font-weight:600}
    header svg{width:56px;height:56px}
    h1{margin-top:56px;font-size:76px;line-height:1.08;font-weight:600;letter-spacing:-.02em;
      text-wrap:balance}
    ul{margin-top:auto;list-style:none;display:grid;gap:18px;font-size:32px;color:#c3ccd8;
      position:relative}
    ul::before{content:"";position:absolute;left:11px;top:20px;bottom:20px;width:6px;
      background:#6f8cff}
    li{display:flex;align-items:center;gap:26px;position:relative}
    i{width:28px;height:28px;border-radius:50%;background:#0e131a;border:6px solid #6f8cff}
  </style><header>${icon}<span>System Design Academy</span></header>
  <h1>${escapeHtml(title)}</h1><ul>${stops}</ul>`);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: fileURLToPath(new URL(`${file}.png`, OUT)) });
  console.log(`wrote public/og/${file}.png`);
}
await browser.close();
