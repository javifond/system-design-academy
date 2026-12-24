import { describe, expect, test } from 'vitest';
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

test('a code block can be focused, so that the keyboard can scroll it, and is left as written', async () => {
  const html = await renderMarkdown('```ts\nif (ZZQX < 1) return "<pre>";\n```', {
    source: 'test',
  });
  expect(html).toContain('<pre tabindex="0"><code');
  expect(html).toContain('if (ZZQX &#x3C; 1) return "&#x3C;pre>";');
});

test('unknown acronyms fail with the source name', async () => {
  await expect(renderMarkdown('The ZZQX thing', { source: 'quiz/dns.q2' })).rejects.toThrow(
    /quiz\/dns\.q2.*ZZQX/,
  );
});

describe('renderMarkdown without tooltips', () => {
  test('keeps the acronym check but leaves terms unwrapped', async () => {
    const html = await renderMarkdown('What does a TLS handshake cost?', {
      source: 'test',
      inline: true,
      tooltips: false,
    });
    expect(html).toBe('What does a TLS handshake cost?');
    await expect(renderMarkdown('About ZZQ', { source: 'test', tooltips: false })).rejects.toThrow(
      /ZZQ/,
    );
  });
});
