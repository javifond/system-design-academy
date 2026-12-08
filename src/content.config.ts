import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { LessonFrontmatterSchema } from './data/schemas';

const lessons = defineCollection({
  loader: glob({
    base: './src/content/lessons',
    pattern: '*.mdx',
    // "01-client-server-request-lifecycle.mdx" → "client-server-request-lifecycle"
    generateId: ({ entry }) => entry.replace(/\.mdx$/, '').replace(/^\d+-/, ''),
  }),
  schema: LessonFrontmatterSchema,
});

export const collections = { lessons };
