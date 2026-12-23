import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { LessonFrontmatterSchema } from './data/schemas';

const lessons = defineCollection({
  loader: glob({
    base: './src/content/lessons',
    pattern: '*.mdx',
    // "01-request-path.mdx" → "request-path"
    generateId: ({ entry }) => entry.replace(/\.mdx$/, '').replace(/^\d+-/, ''),
  }),
  schema: LessonFrontmatterSchema,
});

export const collections = { lessons };
