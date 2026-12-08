import type { Element } from 'hast';
import type { Parent, Root, RootContent } from 'mdast';

/**
 * Replaces ```mermaid code blocks with a diagram container. The source stays as visible fallback
 * text; mermaid-loader.ts renders the SVG in the browser (lazily, theme-aware). The custom node has
 * no mdast children, so remark-terms never scans or wraps diagram source.
 */
export default function remarkMermaid() {
  return (tree: Root): void => {
    const visit = (parent: Parent): void => {
      parent.children = parent.children.map((child) => {
        if (child.type === 'code' && child.lang === 'mermaid') {
          const fallback: Element = {
            type: 'element',
            tagName: 'code',
            properties: {},
            children: [{ type: 'text', value: child.value }],
          };
          return {
            type: 'mermaidDiagram',
            data: {
              hName: 'div',
              hProperties: { className: ['mermaid-diagram'], dataSource: child.value },
              hChildren: [fallback],
            },
          } as unknown as RootContent;
        }
        if ('children' in child) visit(child);
        return child;
      });
    };
    visit(tree);
  };
}
