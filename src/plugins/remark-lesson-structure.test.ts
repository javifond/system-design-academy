import { describe, expect, test } from 'vitest';
import remarkMdx from 'remark-mdx';
import remarkParse from 'remark-parse';
import { unified } from 'unified';
import { VFile } from 'vfile';
import remarkLessonStructure from './remark-lesson-structure';

const LESSON_PATH = '/repo/src/content/lessons/01-example.mdx';

async function check(markdown: string, path = LESSON_PATH): Promise<void> {
  const processor = unified().use(remarkParse).use(remarkMdx).use(remarkLessonStructure);
  const file = new VFile({ value: markdown, path });
  await processor.run(processor.parse(file), file);
}

const section = (title: string, body = 'Text.') => `## ${title}\n\n${body}\n`;
const deepDiveBody = [
  'How it works.',
  '<Compare title="A vs B">\n\nTable.\n\n</Compare>',
  '### Failure modes\n\nThings break.',
  '### When not to use it\n\nSometimes.',
].join('\n\n');
const valid = [
  section('Real-life simile'),
  section('Deep dive', deepDiveBody),
  section('Production scenario'),
].join('\n');

describe('remarkLessonStructure', () => {
  test('accepts the exact template', async () => {
    await expect(check(valid)).resolves.toBeUndefined();
  });

  test('rejects a missing section and names it', async () => {
    const doc = [section('Real-life simile'), section('Deep dive', deepDiveBody)].join('\n');
    await expect(check(doc)).rejects.toThrow(/Production scenario/);
  });

  test('rejects sections out of order', async () => {
    const doc = [
      section('Deep dive', deepDiveBody),
      section('Real-life simile'),
      section('Production scenario'),
    ].join('\n');
    await expect(check(doc)).rejects.toThrow(/H2 sections must be exactly/);
  });

  test('rejects an extra H2', async () => {
    await expect(check(`${valid}\n${section('Summary')}`)).rejects.toThrow(/Summary/);
  });

  test('rejects an H1', async () => {
    await expect(check(`# Title\n\n${valid}`)).rejects.toThrow(/H1/);
  });

  test('rejects a deep dive without a Compare table', async () => {
    const body = deepDiveBody.replace(/<Compare[\s\S]*?<\/Compare>/, 'No table.');
    const doc = [
      section('Real-life simile'),
      section('Deep dive', body),
      section('Production scenario'),
    ].join('\n');
    await expect(check(doc)).rejects.toThrow(/<Compare>/);
  });

  test('rejects a deep dive without "When not to use it"', async () => {
    const body = deepDiveBody.replace('### When not to use it\n\nSometimes.', '');
    const doc = [
      section('Real-life simile'),
      section('Deep dive', body),
      section('Production scenario'),
    ].join('\n');
    await expect(check(doc)).rejects.toThrow(/When not to use it/);
  });

  test('ignores files outside the lessons folder', async () => {
    await expect(
      check('# Anything\n\nGoes.', '/repo/src/pages/about.mdx'),
    ).resolves.toBeUndefined();
  });
});
