import { describe, expect, test } from 'vitest';
import {
  checkBudgets,
  measurePage,
  pageScripts,
  resolveImport,
  staticImports,
  toDistPath,
  type Budgets,
  type PageReport,
} from './bundle-report';

const HTML = `<!doctype html><html><head>
<script>(function(){document.documentElement.dataset.theme='light'})();</script>
<script type="application/json" id="data">{"not":"code"}</script>
</head><body>
<astro-island uid="a" component-url="/_astro/Quiz.abc.js" component-export="default" renderer-url="/_astro/client.def.js" ssr client="visible"></astro-island>
<astro-island uid="b" component-url="/_astro/Search.ghi.js" renderer-url="/_astro/client.def.js" before-hydration-url="/_astro/before.jkl.js" client="idle"></astro-island>
<script type="module" src="/_astro/BaseLayout.mno.js"></script>
<script type="module">import "/_astro/inline-dep.pqr.js"; console.log(1);</script>
</body></html>`;

describe('pageScripts', () => {
  test('finds script files, inline code and island files', () => {
    const scripts = pageScripts(HTML);
    expect(scripts.files).toEqual(['/_astro/BaseLayout.mno.js']);
    expect(scripts.inline).toHaveLength(2);
    expect(scripts.inline[0]).toContain('dataset.theme');
    expect(scripts.inline[1]).toContain('inline-dep');
    expect(scripts.islands).toEqual([
      '/_astro/Quiz.abc.js',
      '/_astro/client.def.js',
      '/_astro/Search.ghi.js',
      '/_astro/before.jkl.js',
    ]);
  });
});

describe('staticImports', () => {
  test('lists static imports and re-exports, minified or not', () => {
    const code =
      'import{r as e}from"./runtime.js";import"./side.js";import * as m from \'./ns.js\';' +
      'export{a}from"./re.js";export*from"./all.js";\nimport def, { x } from "./both.js";';
    expect(staticImports(code)).toEqual([
      './runtime.js',
      './side.js',
      './ns.js',
      './re.js',
      './all.js',
      './both.js',
    ]);
  });

  test('ignores dynamic imports, which load later', () => {
    const code =
      'const m=import("./mermaid.js");await import(`./other.js`);import("./x.js").then()';
    expect(staticImports(code)).toEqual([]);
  });

  test('ignores words that only contain "import"', () => {
    expect(staticImports('const reimport="./a.js"; x.importScripts("./b.js")')).toEqual([]);
  });
});

describe('toDistPath and resolveImport', () => {
  test('strips the base from a page URL', () => {
    expect(toDistPath('/_astro/a.js', '/')).toBe('_astro/a.js');
    expect(toDistPath('/sda/_astro/a.js', '/sda/')).toBe('_astro/a.js');
    expect(toDistPath('/sda/_astro/a.js', '/sda')).toBe('_astro/a.js');
  });

  test('resolves a chunk’s relative and absolute imports', () => {
    expect(resolveImport('_astro/a.js', './b.js', '/')).toBe('_astro/b.js');
    expect(resolveImport('_astro/a.js', '../x/c.js', '/')).toBe('x/c.js');
    expect(resolveImport('_astro/a.js', '/sda/_astro/d.js', '/sda/')).toBe('_astro/d.js');
    expect(resolveImport('_astro/a.js', 'react', '/')).toBeUndefined();
  });
});

describe('measurePage', () => {
  const files: Record<string, string> = {
    '_astro/BaseLayout.mno.js': 'import"./shared.js";' + 'a'.repeat(100),
    '_astro/shared.js': 'b'.repeat(200),
    '_astro/inline-dep.pqr.js': 'c'.repeat(50),
    '_astro/Quiz.abc.js': 'import"./shared.js";import"./react.js";const l=()=>import("./lazy.js");',
    '_astro/react.js': 'r'.repeat(1000),
    '_astro/client.def.js': 'import"./react.js";' + 'd'.repeat(300),
    '_astro/Search.ghi.js': 's'.repeat(400),
    '_astro/before.jkl.js': 'x'.repeat(10),
    '_astro/lazy.js': 'z'.repeat(5000),
  };
  const read = (path: string) => {
    const code = files[path];
    if (code === undefined) throw new Error(`missing ${path}`);
    return code;
  };

  test('counts first-paint scripts with their static imports, and island code once', () => {
    const report = measurePage('lessons/x/index.html', HTML, { base: '/', read });
    expect(report.page).toBe('/lessons/x');
    expect(report.firstPaint.files).toEqual([
      '_astro/BaseLayout.mno.js',
      '_astro/inline-dep.pqr.js',
      '_astro/shared.js',
    ]);
    // Island files exclude what first paint already loaded, and never the lazy chunk.
    expect(report.islands.files).toEqual([
      '_astro/Quiz.abc.js',
      '_astro/Search.ghi.js',
      '_astro/before.jkl.js',
      '_astro/client.def.js',
      '_astro/react.js',
    ]);
    const inlineBytes = pageScripts(HTML).inline.reduce((n, code) => n + code.length, 0);
    expect(report.firstPaint.raw).toBe(120 + 200 + 50 + inlineBytes);
    expect(report.islands.raw).toBe(
      read('_astro/Quiz.abc.js').length + 400 + 10 + read('_astro/client.def.js').length + 1000,
    );
    expect(report.firstPaint.gzip).toBeGreaterThan(0);
    expect(report.firstPaint.gzip).toBeLessThan(report.firstPaint.raw);
  });
});

describe('checkBudgets', () => {
  const budgets: Budgets = { firstPaintGzip: 1000, islandsGzip: 5000 };
  const page = (name: string, first: number, islands: number): PageReport => ({
    page: name,
    firstPaint: { files: [], raw: first * 3, gzip: first },
    islands: { files: [], raw: islands * 3, gzip: islands },
  });

  test('passes pages within budget', () => {
    expect(checkBudgets([page('/', 1000, 5000)], budgets)).toEqual([]);
  });

  test('names each page and measure over budget', () => {
    expect(checkBudgets([page('/', 1001, 10), page('/mock', 10, 6000)], budgets)).toEqual([
      '/: first-paint JavaScript is 1001 B gzip, over the 1000 B budget',
      '/mock: island JavaScript is 6000 B gzip, over the 5000 B budget',
    ]);
  });
});
