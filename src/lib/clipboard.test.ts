import { expect, test } from 'vitest';
import { copyText } from './clipboard';

test('returns copied when the clipboard write succeeds', async () => {
  let written = '';
  const clipboard = {
    writeText: (text: string) => {
      written = text;
      return Promise.resolve();
    },
  };
  await expect(copyText('hello', clipboard)).resolves.toBe('copied');
  expect(written).toBe('hello');
});

test('returns manual when the clipboard write is rejected', async () => {
  const clipboard = {
    writeText: () => Promise.reject(new DOMException('denied', 'NotAllowedError')),
  };
  await expect(copyText('hello', clipboard)).resolves.toBe('manual');
});

test('returns manual when there is no clipboard', async () => {
  await expect(copyText('hello', undefined)).resolves.toBe('manual');
});
