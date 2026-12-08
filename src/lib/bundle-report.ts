import { dirname, join, normalize } from 'node:path/posix';
import { gzipSync } from 'node:zlib';

/** Scripts a built page loads: script files, inline code, and the files its islands hydrate with. */
export interface PageScripts {
  files: string[];
  inline: string[];
  islands: string[];
}

export interface Measure {
  /** Dist-relative paths, sorted. */
  files: string[];
  raw: number;
  gzip: number;
}

export interface PageReport {
  page: string;
  /** Scripts in the HTML (and their static imports) that run as the page loads. */
  firstPaint: Measure;
  /** What hydrating every island adds on top: components, renderers and their static imports. */
  islands: Measure;
}

export interface Budgets {
  firstPaintGzip: number;
  islandsGzip: number;
}

const ISLAND_ATTRIBUTES = ['component-url', 'renderer-url', 'before-hydration-url'] as const;
const SCRIPT_TYPES = new Set(['', 'module', 'text/javascript']);

function attribute(attributes: string, name: string): string | undefined {
  return new RegExp(`(?:^|\\s)${name}=(["'])(.*?)\\1`, 'i').exec(attributes)?.[2];
}

export function pageScripts(html: string): PageScripts {
  const files: string[] = [];
  const inline: string[] = [];
  for (const [, attributes = '', body = ''] of html.matchAll(
    /<script\b([^>]*)>([\s\S]*?)<\/script>/gi,
  )) {
    const src = attribute(attributes, 'src');
    if (src !== undefined) files.push(src);
    else if (SCRIPT_TYPES.has((attribute(attributes, 'type') ?? '').toLowerCase()))
      inline.push(body);
  }
  const islands: string[] = [];
  for (const [, attributes = ''] of html.matchAll(/<astro-island\b([^>]*)>/gi)) {
    for (const name of ISLAND_ATTRIBUTES) {
      const url = attribute(attributes, name);
      if (url !== undefined && !islands.includes(url)) islands.push(url);
    }
  }
  return { files, inline, islands };
}

/** Specifiers of static `import … from`, bare `import "…"` and `export … from`; never `import()`. */
export function staticImports(code: string): string[] {
  const pattern = /(?<![\w$.])(?:import|export)\s*(?:[\w$*{}\s,]+?\s*from\s*)?(["'])([^"'\n]+)\1/g;
  return [...code.matchAll(pattern)].map((match) => match[2] ?? '');
}

/** A page URL (base-prefixed) as a path inside dist/. */
export function toDistPath(url: string, base: string): string {
  const root = `/${base}/`.replace(/\/{2,}/g, '/');
  const path = url.split(/[?#]/)[0] ?? '';
  return path.startsWith(root) ? path.slice(root.length) : path.replace(/^\/+/, '');
}

/** Where an import inside `from` (a dist path) points, or undefined for a bare package name. */
export function resolveImport(from: string, specifier: string, base: string): string | undefined {
  if (specifier.startsWith('./') || specifier.startsWith('../')) {
    return normalize(join(dirname(from), specifier));
  }
  if (specifier.startsWith('/')) return toDistPath(specifier, base);
  return undefined;
}

function staticClosure(
  roots: readonly string[],
  base: string,
  read: (path: string) => string,
): Set<string> {
  const seen = new Set<string>();
  const queue = [...roots];
  for (let file = queue.shift(); file !== undefined; file = queue.shift()) {
    if (seen.has(file)) continue;
    seen.add(file);
    for (const specifier of staticImports(read(file))) {
      const target = resolveImport(file, specifier, base);
      if (target !== undefined && !seen.has(target)) queue.push(target);
    }
  }
  return seen;
}

function size(code: string): { raw: number; gzip: number } {
  return { raw: Buffer.byteLength(code), gzip: gzipSync(code, { level: 9 }).length };
}

function measure(
  files: Iterable<string>,
  inline: readonly string[],
  read: (path: string) => string,
): Measure {
  const sorted = [...files].sort();
  let raw = 0;
  let gzip = 0;
  for (const code of [...sorted.map(read), ...inline]) {
    const s = size(code);
    raw += s.raw;
    gzip += s.gzip;
  }
  return { files: sorted, raw, gzip };
}

/** The page's URL path for a dist HTML file: `lessons/dns/index.html` → `/lessons/dns`. */
function pageName(file: string): string {
  if (file === 'index.html') return '/';
  return `/${file.replace(/\/index\.html$/, '')}`;
}

export function measurePage(
  file: string,
  html: string,
  options: { base: string; read: (path: string) => string },
): PageReport {
  const { base, read } = options;
  const scripts = pageScripts(html);
  const firstRoots = [
    ...scripts.files.map((url) => toDistPath(url, base)),
    ...scripts.inline.flatMap((code) =>
      staticImports(code).flatMap((specifier) => resolveImport(file, specifier, base) ?? []),
    ),
  ];
  const firstFiles = staticClosure(firstRoots, base, read);
  const islandFiles = [
    ...staticClosure(
      scripts.islands.map((url) => toDistPath(url, base)),
      base,
      read,
    ),
  ].filter((path) => !firstFiles.has(path));
  return {
    page: pageName(file),
    firstPaint: measure(firstFiles, scripts.inline, read),
    islands: measure(islandFiles, [], read),
  };
}

export function checkBudgets(pages: readonly PageReport[], budgets: Budgets): string[] {
  const problems: string[] = [];
  for (const { page, firstPaint, islands } of pages) {
    if (firstPaint.gzip > budgets.firstPaintGzip) {
      problems.push(
        `${page}: first-paint JavaScript is ${String(firstPaint.gzip)} B gzip, over the ${String(budgets.firstPaintGzip)} B budget`,
      );
    }
    if (islands.gzip > budgets.islandsGzip) {
      problems.push(
        `${page}: island JavaScript is ${String(islands.gzip)} B gzip, over the ${String(budgets.islandsGzip)} B budget`,
      );
    }
  }
  return problems;
}
