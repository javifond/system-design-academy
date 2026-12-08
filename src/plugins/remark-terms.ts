import type { Nodes, Parent, Root, RootContent, Text } from 'mdast';
import type { VFile } from 'vfile';
import { ACRONYM_ALLOWLIST, buildTermIndex, findTerms } from '../lib/acronyms';
import type { GlossaryEntry } from '../data/schemas';

export interface RemarkTermsOptions {
  glossary: readonly GlossaryEntry[];
  allowlist?: Iterable<string>;
}

const SKIP = new Set([
  'code',
  'inlineCode',
  'mdxFlowExpression',
  'mdxTextExpression',
  'mdxjsEsm',
  'html',
]);
const NO_WRAP = new Set(['heading', 'link', 'linkReference']);
/** JSX string props that end up visible to readers; checked for acronyms but never wrapped. */
const VISIBLE_ATTRIBUTES = new Set(['title', 'note', 'label', 'caption', 'alt', 'summary']);

function isJsxNamed(node: { type: string }, name: string): boolean {
  return (
    (node.type === 'mdxJsxFlowElement' || node.type === 'mdxJsxTextElement') &&
    'name' in node &&
    node.name === name
  );
}

/** Markup contract shared with Term.astro and term-tooltip.ts. */
export function termProperties(entry: GlossaryEntry): Record<string, string | number | string[]> {
  return {
    className: ['term'],
    dataTerm: entry.id,
    dataTipTitle: entry.expansion ?? entry.term,
    dataTip: entry.short,
    tabIndex: 0,
  };
}

/**
 * Wraps the first occurrence per H2 section of each glossary acronym in <abbr class="term"> and
 * fails the build on any acronym-shaped token with no glossary entry.
 */
export default function remarkTerms(options: RemarkTermsOptions) {
  const index = buildTermIndex(options.glossary);
  const allowlist = new Set([...ACRONYM_ALLOWLIST, ...(options.allowlist ?? [])]);

  return (tree: Root, file: VFile): void => {
    const seen = new Set<string>();

    const fail = (token: string, node: Text, offset: number): never => {
      const before = node.value.slice(0, offset).split('\n');
      const start = node.position?.start;
      const line = (start?.line ?? 1) + before.length - 1;
      const lastLine = before.at(-1) ?? '';
      const column = before.length === 1 ? (start?.column ?? 1) + offset : lastLine.length + 1;
      return file.fail(
        `Unknown acronym "${token}" at ${String(line)}:${String(column)}. Add it to src/data/glossary.ts (or the allowlist in src/lib/acronyms.ts).`,
        { place: { line, column } },
      );
    };

    const processText = (node: Text, wrap: boolean): RootContent[] => {
      const hits = findTerms(node.value, index, allowlist);
      const out: RootContent[] = [];
      let cursor = 0;
      for (const hit of hits) {
        if (!hit.entry) fail(hit.token, node, hit.start);
        const entry = hit.entry;
        if (!entry || !wrap || seen.has(entry.id)) continue;
        seen.add(entry.id);
        if (hit.start > cursor)
          out.push({ type: 'text', value: node.value.slice(cursor, hit.start) });
        out.push({
          type: 'text',
          value: hit.token,
          data: { hName: 'abbr', hProperties: termProperties(entry) },
        });
        cursor = hit.end;
      }
      if (cursor === 0) return [node];
      if (cursor < node.value.length) out.push({ type: 'text', value: node.value.slice(cursor) });
      return out;
    };

    const checkAttributes = (node: {
      type: string;
      position?: Root['position'];
      attributes?: unknown;
    }): void => {
      if (node.type !== 'mdxJsxFlowElement' && node.type !== 'mdxJsxTextElement') return;
      if (!Array.isArray(node.attributes)) return;
      for (const attribute of node.attributes as {
        type: string;
        name?: string;
        value?: unknown;
      }[]) {
        if (attribute.type !== 'mdxJsxAttribute' || typeof attribute.value !== 'string') continue;
        if (!attribute.name || !VISIBLE_ATTRIBUTES.has(attribute.name)) continue;
        const unknown = findTerms(attribute.value, index, allowlist).find((hit) => !hit.entry);
        if (!unknown) continue;
        const start = node.position?.start;
        file.fail(
          `Unknown acronym "${unknown.token}" in ${attribute.name}="…" at ${String(start?.line ?? 1)}:${String(start?.column ?? 1)}. Add it to src/data/glossary.ts.`,
          { place: start ?? null },
        );
      }
    };

    const walk = (node: Nodes, wrap: boolean): void => {
      if (SKIP.has(node.type)) return;
      checkAttributes(node);
      if (node.type === 'heading' && node.depth <= 2) seen.clear();
      if (!('children' in node)) return;
      const parent = node as Parent;
      const childWrap = wrap && !NO_WRAP.has(node.type) && !isJsxNamed(node, 'Term');
      const next: RootContent[] = [];
      for (const child of parent.children) {
        if (child.type === 'text') next.push(...processText(child, childWrap));
        else {
          walk(child, childWrap);
          next.push(child);
        }
      }
      parent.children = next;
    };

    walk(tree, true);
  };
}
