import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import react from '@astrojs/react';
import { unified } from '@astrojs/markdown-remark';
import tailwindcss from '@tailwindcss/vite';
import pagefind from 'astro-pagefind';
import { GLOSSARY } from './src/data/glossary';
import remarkLessonStructure from './src/plugins/remark-lesson-structure';
import remarkMermaid from './src/plugins/remark-mermaid';
import remarkTerms from './src/plugins/remark-terms';

export default defineConfig({
  // Astro 7 defaults to 'jsx' whitespace handling, which glues inline elements
  // (e.g. glossary <abbr> terms) to neighbouring words.
  compressHTML: true,
  integrations: [mdx(), react(), pagefind()],
  markdown: {
    // Astro 7 defaults to Sätteri; our content checks are remark plugins.
    processor: unified({
      // Order matters: terms and structure see the original tree; mermaid replaces code blocks last.
      remarkPlugins: [[remarkTerms, { glossary: GLOSSARY }], remarkLessonStructure, remarkMermaid],
      rehypePlugins: [],
    }),
  },
  vite: {
    plugins: [tailwindcss()],
  },
});
