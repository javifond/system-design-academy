import type { Nodes, Root, RootContent } from 'mdast';
import { toString } from 'mdast-util-to-string';
import type { VFile } from 'vfile';

export const REQUIRED_SECTIONS = ['Real-life simile', 'Deep dive', 'Production scenario'] as const;
export const REQUIRED_DEEP_DIVE_SUBSECTIONS = ['Failure modes', 'When not to use it'] as const;

const isHeading = (node: RootContent, depth: number): boolean =>
  node.type === 'heading' && node.depth === depth;

function containsJsx(node: Nodes, name: string): boolean {
  if (
    (node.type === 'mdxJsxFlowElement' || node.type === 'mdxJsxTextElement') &&
    'name' in node &&
    node.name === name
  ) {
    return true;
  }
  return 'children' in node && node.children.some((child) => containsJsx(child, name));
}

/**
 * Enforces the lesson template for MDX under src/content/lessons: exactly the three body sections
 * in order (the layout renders header, cheat sheet and quiz), and a Deep dive that has a <Compare>
 * table plus "Failure modes" and "When not to use it" subsections.
 */
export default function remarkLessonStructure() {
  return (tree: Root, file: VFile): void => {
    if (!file.path.replaceAll('\\', '/').includes('/src/content/lessons/')) return;

    const problems: string[] = [];
    const top = tree.children;

    if (top.some((node) => isHeading(node, 1))) {
      problems.push('Lessons must not contain an H1; the layout renders the title.');
    }

    const h2s = top.filter((node) => isHeading(node, 2)).map((node) => toString(node).trim());
    if (h2s.join('|') !== REQUIRED_SECTIONS.join('|')) {
      problems.push(
        `H2 sections must be exactly: ${REQUIRED_SECTIONS.join(' → ')}. Found: ${h2s.join(' → ') || '(none)'}.`,
      );
    }

    const start = top.findIndex(
      (node) => isHeading(node, 2) && toString(node).trim() === 'Deep dive',
    );
    if (start !== -1) {
      const nextH2 = top.findIndex((node, i) => i > start && isHeading(node, 2));
      const deepDive = top.slice(start + 1, nextH2 === -1 ? undefined : nextH2);
      const h3s = deepDive
        .filter((node) => isHeading(node, 3))
        .map((node) => toString(node).trim());
      for (const required of REQUIRED_DEEP_DIVE_SUBSECTIONS) {
        if (!h3s.includes(required)) problems.push(`Deep dive needs an H3 "${required}".`);
      }
      if (!deepDive.some((node) => containsJsx(node, 'Compare'))) {
        problems.push('Deep dive needs at least one <Compare> table.');
      }
    }

    if (problems.length > 0) file.fail(`Lesson structure: ${problems.join(' ')}`);
  };
}
