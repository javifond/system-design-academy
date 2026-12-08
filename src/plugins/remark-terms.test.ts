import { describe, expect, test } from 'vitest';
import rehypeStringify from 'rehype-stringify';
import remarkParse from 'remark-parse';
import remarkRehype from 'remark-rehype';
import { unified } from 'unified';
import { TEST_GLOSSARY } from '../lib/test-glossary';
import remarkTerms from './remark-terms';

async function render(markdown: string): Promise<string> {
  const file = await unified()
    .use(remarkParse)
    .use(remarkTerms, { glossary: TEST_GLOSSARY })
    .use(remarkRehype)
    .use(rehypeStringify)
    .process(markdown);
  return String(file);
}

const countTerms = (html: string, id: string) => html.split(`data-term="${id}"`).length - 1;

describe('remarkTerms', () => {
  test('wraps only the first occurrence in a section', async () => {
    const html = await render('DNS and DNS again.');
    expect(countTerms(html, 'dns')).toBe(1);
    expect(html).toContain('<abbr class="term" data-term="dns"');
    expect(html).toContain('tabindex="0"');
    expect(html).toContain('data-tip-title="Domain Name System"');
  });

  test('wraps again after a new H2 section', async () => {
    const html = await render('DNS here.\n\n## Next\n\nDNS there.');
    expect(countTerms(html, 'dns')).toBe(2);
  });

  test('does not wrap or check inline code and fenced code', async () => {
    const html = await render('Use `DNS` and `FOO`.\n\n```\nFOO DNS\n```');
    expect(countTerms(html, 'dns')).toBe(0);
  });

  test('checks headings but does not wrap inside them', async () => {
    const html = await render('## DNS basics\n\nText.');
    expect(countTerms(html, 'dns')).toBe(0);
    await expect(render('## FOO basics')).rejects.toThrow(/FOO/);
  });

  test('checks link text but does not wrap it', async () => {
    const html = await render('[DNS docs](https://example.com)');
    expect(countTerms(html, 'dns')).toBe(0);
    await expect(render('[FOO](https://example.com)')).rejects.toThrow(/FOO/);
  });

  test('fails on an unknown acronym with its line and column', async () => {
    await expect(render('Line one.\n\nLine two.\n\nThe FOO is here.')).rejects.toThrow(
      /Unknown acronym "FOO" at 5:5/,
    );
  });
});

describe('remarkTerms with MDX', () => {
  async function renderMdx(markdown: string): Promise<void> {
    const { default: remarkMdx } = await import('remark-mdx');
    const processor = unified()
      .use(remarkParse)
      .use(remarkMdx)
      .use(remarkTerms, { glossary: TEST_GLOSSARY });
    await processor.run(processor.parse(markdown));
  }

  test('checks string attributes on JSX components', async () => {
    await expect(renderMdx('<Compare title="FOO vs DNS">\n\nText.\n\n</Compare>')).rejects.toThrow(
      /FOO/,
    );
    await expect(
      renderMdx('<Compare title="TCP vs DNS">\n\nText.\n\n</Compare>'),
    ).resolves.toBeUndefined();
  });
});
