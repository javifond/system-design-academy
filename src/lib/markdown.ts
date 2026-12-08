import rehypeStringify from 'rehype-stringify';
import remarkGfm from 'remark-gfm';
import remarkParse from 'remark-parse';
import remarkRehype from 'remark-rehype';
import { unified } from 'unified';
import { GLOSSARY } from '../data/glossary';
import remarkTerms from '../plugins/remark-terms';

const processor = unified()
  .use(remarkParse)
  .use(remarkGfm)
  .use(remarkTerms, { glossary: GLOSSARY })
  .use(remarkRehype)
  .use(rehypeStringify);

/**
 * Build-time Markdown → HTML for strings that live in data files (quiz, cheat sheet, glossary).
 * Runs the same glossary pipeline as MDX lessons, so unknown acronyms fail the build here too.
 */
export async function renderMarkdown(
  markdown: string,
  options: { source: string; inline?: boolean; tooltips?: boolean },
): Promise<string> {
  let html: string;
  try {
    html = String(await processor.process({ value: markdown, path: options.source }));
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    throw new Error(`${options.source}: ${reason}`, { cause: error });
  }
  // Still checked for unknown acronyms above; only the tooltip markup is dropped (e.g. flashcard fronts,
  // where a tooltip would show the answer).
  if (options.tooltips === false)
    html = html.replace(/<abbr class="term"[^>]*>([\s\S]*?)<\/abbr>/g, '$1');
  if (options.inline) {
    const single = /^<p>([\s\S]*)<\/p>$/.exec(html.trim());
    if (single?.[1] !== undefined && !single[1].includes('<p>')) return single[1];
  }
  return html;
}
