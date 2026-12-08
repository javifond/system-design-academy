import { expect, test } from 'vitest';
import rehypeStringify from 'rehype-stringify';
import remarkParse from 'remark-parse';
import remarkRehype from 'remark-rehype';
import { unified } from 'unified';
import remarkMermaid from './remark-mermaid';

async function render(markdown: string): Promise<string> {
  return String(
    await unified()
      .use(remarkParse)
      .use(remarkMermaid)
      .use(remarkRehype)
      .use(rehypeStringify)
      .process(markdown),
  );
}

test('turns a mermaid code block into a diagram container with the source as fallback', async () => {
  const html = await render('```mermaid\ngraph TD; A-->B\n```');
  expect(html).toMatch(/^<div class="mermaid-diagram" data-source="graph TD; A-->B">/);
  expect(html).toContain('<code>graph TD; A-->B</code>');
  expect(html).not.toContain('<pre');
});

test('leaves other code blocks untouched', async () => {
  const html = await render('```ts\nconst a = 1;\n```');
  expect(html).toContain('<pre><code class="language-ts">');
});
