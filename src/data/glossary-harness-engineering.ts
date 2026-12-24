import type { GlossaryDraft } from './glossary';

/** Terms first taught in the harness engineering course. */
export const GLOSSARY_HARNESS_ENGINEERING: GlossaryDraft[] = [
  {
    id: 'ai',
    term: 'AI',
    expansion: 'Artificial intelligence',
    short:
      'Software that performs tasks associated with human judgement, here built on language models.',
    definition:
      'Artificial intelligence: software that performs tasks usually associated with human judgement. In this academy it means applications and agents built on large language models.',
    lesson: 'prompt-context-harness',
  },
  {
    id: 'mcp',
    term: 'MCP',
    expansion: 'Model Context Protocol',
    short: 'An open protocol that connects AI applications to external tools and data.',
    definition:
      'An open protocol for connecting AI applications to external systems. A server exposes tools, resources and prompts; a client inside the application discovers and uses them, so one integration can serve many applications.',
    lesson: 'tools-and-mcp',
  },
];
