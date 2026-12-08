// JavaScript per page of the built site, against budgets. Run after `pnpm build`:
//   node scripts/bundle-report.ts [--base /sub-path/]
// First paint: script files in the HTML, inline scripts, and their static imports.
// Islands: what hydrating every island on the page adds (components, renderers, their imports).
// Lazy chunks (dynamic import(), such as Mermaid and Pagefind) count in neither.
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { checkBudgets, measurePage, type Budgets } from '../src/lib/bundle-report.ts';

/**
 * Measured on the finished site (gzip): first paint 16.1-18.3 KB on every page (37.0 KB before the
 * progress store moved to zod/mini); islands 69.6-113.6 KB, the most on Lesson 1 (quiz,
 * request-lifecycle widget and search on React). Budgets leave about 20% headroom, so a stray
 * import of a large library fails the build.
 */
const BUDGETS: Budgets = { firstPaintGzip: 22_500, islandsGzip: 140_000 };

const DIST = fileURLToPath(new URL('../dist/', import.meta.url));
const baseFlag = process.argv.indexOf('--base');
const base = baseFlag === -1 ? '/' : (process.argv[baseFlag + 1] ?? '/');

const files = readdirSync(DIST, { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile())
  .map((entry) => relative(DIST, join(entry.parentPath, entry.name)).split(sep).join('/'));
const cache = new Map<string, string>();
const read = (path: string): string => {
  let code = cache.get(path);
  if (code === undefined) {
    code = readFileSync(join(DIST, path), 'utf8');
    cache.set(path, code);
  }
  return code;
};

const pages = files
  .filter((file) => file.endsWith('.html'))
  .sort()
  .map((file) => measurePage(file, read(file), { base, read }));

const kb = (bytes: number) => `${(bytes / 1024).toFixed(1)} KB`;
const pad = (text: string, width: number) => text.padEnd(width);
const width = Math.max(...pages.map((p) => p.page.length), 4) + 2;

console.log(`\nJavaScript per page (raw / gzip)\n`);
console.log(`${pad('Page', width)}${pad('First paint', 24)}Islands`);
for (const { page, firstPaint, islands } of pages) {
  console.log(
    `${pad(page, width)}${pad(`${kb(firstPaint.raw)} / ${kb(firstPaint.gzip)}`, 24)}${kb(islands.raw)} / ${kb(islands.gzip)}`,
  );
}

const eager = new Set(pages.flatMap((p) => [...p.firstPaint.files, ...p.islands.files]));
const chunks = files
  .filter((file) => file.endsWith('.js'))
  .map((file) => ({
    file,
    raw: Buffer.byteLength(read(file)),
    gzip: gzipSync(read(file), { level: 9 }).length,
  }))
  .sort((a, b) => b.raw - a.raw)
  .slice(0, 10);
console.log(`\nLargest chunks site-wide (raw / gzip)\n`);
for (const chunk of chunks) {
  const when = eager.has(chunk.file) ? 'page load or hydration' : 'lazy (dynamic import)';
  console.log(`${pad(chunk.file, 56)}${pad(`${kb(chunk.raw)} / ${kb(chunk.gzip)}`, 24)}${when}`);
}

const worst = (pick: (p: (typeof pages)[number]) => number) => Math.max(...pages.map(pick));
console.log(
  `\nBudgets (gzip): first paint ${kb(worst((p) => p.firstPaint.gzip))} of ${kb(BUDGETS.firstPaintGzip)}, islands ${kb(worst((p) => p.islands.gzip))} of ${kb(BUDGETS.islandsGzip)}`,
);
const problems = checkBudgets(pages, BUDGETS);
if (problems.length > 0) {
  console.error(`\nOver budget:\n${problems.map((p) => `  ${p}`).join('\n')}`);
  process.exit(1);
}
console.log('All pages within budget.');
