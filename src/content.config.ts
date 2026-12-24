import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { LessonFrontmatterSchema } from './data/schemas';

const lessons = defineCollection({
  loader: glob({
    base: './src/content/lessons',
    pattern: '*/*.mdx',
    // "foundations/01-request-path.mdx" → "request-path"; slugs are unique across courses.
    generateId: ({ entry }) => entry.replace(/^.*\//, '').replace(/^\d+-|\.mdx$/g, ''),
  }),
  schema: LessonFrontmatterSchema,
});

export const collections = { lessons };
