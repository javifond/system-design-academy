import { expect, test } from 'vitest';
import { renderMarkdown } from './markdown';

test('inline rendering drops the paragraph wrapper and wraps glossary terms', async () => {
  const html = await renderMarkdown('**DNS** maps names', { source: 'test', inline: true });
  expect(html.startsWith('<p>')).toBe(false);
  expect(html).toContain('class="term"');
  expect(html).toContain('<strong>');
});

test('block rendering keeps paragraphs', async () => {
  const html = await renderMarkdown('One.\n\nTwo.', { source: 'test' });
  expect(html).toBe('<p>One.</p>\n<p>Two.</p>');
});

test('unknown acronyms fail with the source name', async () => {
  await expect(renderMarkdown('The ZZQX thing', { source: 'quiz/dns.q2' })).rejects.toThrow(
    /quiz\/dns\.q2.*ZZQX/,
  );
});
