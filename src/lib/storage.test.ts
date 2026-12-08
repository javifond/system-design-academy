import { expect, test } from 'vitest';
import { createSafeStorage } from './storage';
import { FakeStorage } from './test-utils';

test('uses the backing store when it works', () => {
  const backing = new FakeStorage();
  const storage = createSafeStorage(() => backing);
  storage.set('k', 'v');
  expect(storage.persistent).toBe(true);
  expect(backing.getItem('k')).toBe('v');
  expect(storage.get('k')).toBe('v');
});

test('falls back to memory when the backing getter throws', () => {
  const storage = createSafeStorage(() => {
    throw new DOMException('denied', 'SecurityError');
  });
  expect(storage.persistent).toBe(false);
  storage.set('k', 'v');
  expect(storage.get('k')).toBe('v');
  storage.remove('k');
  expect(storage.get('k')).toBeNull();
});

test('falls back to memory when no backing store exists', () => {
  const storage = createSafeStorage(() => undefined);
  expect(storage.persistent).toBe(false);
  storage.set('k', 'v');
  expect(storage.get('k')).toBe('v');
});

test('switches to memory and keeps the value when a later write throws', () => {
  const backing = new FakeStorage();
  backing.setItem('existing', 'kept');
  const storage = createSafeStorage(() => backing);
  expect(storage.persistent).toBe(true);
  backing.failSet = new DOMException('full', 'QuotaExceededError');
  storage.set('k', 'v');
  expect(storage.persistent).toBe(false);
  expect(storage.get('k')).toBe('v');
  expect(storage.get('existing')).toBe('kept');
});
