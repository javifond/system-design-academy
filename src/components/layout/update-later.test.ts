import { describe, expect, test } from 'vitest';
import { LATER_FOR_MS, laterChoice, laterHolds } from './update-later';

const NOW = Date.UTC(2026, 11, 9, 9, 0);
const HOUR = 60 * 60 * 1000;

describe('laterHolds', () => {
  test('“Later” lasts 12 hours', () => {
    expect(LATER_FOR_MS).toBe(12 * HOUR);
  });

  test('holds for the same version within 12 hours, reloads and restored sessions included', () => {
    const saved = laterChoice('v2', NOW);
    expect(laterHolds(saved, 'v2', NOW)).toBe(true);
    expect(laterHolds(saved, 'v2', NOW + 12 * HOUR - 1)).toBe(true);
  });

  test('expires after 12 hours, so the prompt shows again', () => {
    expect(laterHolds(laterChoice('v2', NOW), 'v2', NOW + 12 * HOUR)).toBe(false);
    expect(laterHolds(laterChoice('v2', NOW), 'v2', NOW + 72 * HOUR)).toBe(false);
  });

  test('a newer deploy prompts again at once', () => {
    expect(laterHolds(laterChoice('v2', NOW), 'v3', NOW + HOUR)).toBe(false);
  });

  test('a worker that did not say its version is told apart from one that did', () => {
    expect(laterHolds(laterChoice(undefined, NOW), undefined, NOW + HOUR)).toBe(true);
    expect(laterHolds(laterChoice('v2', NOW), undefined, NOW + HOUR)).toBe(false);
    expect(laterHolds(laterChoice(undefined, NOW), 'v3', NOW + HOUR)).toBe(false);
  });

  test('the old value with no expiry, nothing saved, or anything malformed never holds', () => {
    for (const saved of [null, '1', '', '{', 'null', '[]', '{"at":"soon","version":"v2"}']) {
      expect(laterHolds(saved, 'v2', NOW)).toBe(false);
    }
  });

  test('a choice dated in the future (the clock moved back) does not hold', () => {
    expect(laterHolds(laterChoice('v2', NOW + HOUR), 'v2', NOW)).toBe(false);
  });
});
