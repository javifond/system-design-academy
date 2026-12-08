import { describe, expect, test } from 'vitest';
import { GLOSSARY } from '../../data/glossary';
import { buildTermIndex, findTerms } from '../../lib/acronyms';
import { POLICIES, PRESETS, simulate, type Policy } from './model';
import { COPY, POLICY_NAMES, PRESET_TEXT } from './copy';

describe('cache eviction copy', () => {
  test('uses only acronyms that have glossary entries', () => {
    const text = [
      ...Object.values(COPY),
      ...Object.values(POLICY_NAMES),
      ...Object.values(PRESET_TEXT),
    ].join('\n');
    const unknown = findTerms(text, buildTermIndex(GLOSSARY))
      .filter((hit) => !hit.entry)
      .map((hit) => hit.token);
    expect(unknown).toEqual([]);
  });

  test('says which LFU it models: counts since insertion, ties to the least recently used', () => {
    expect(COPY.assumption).toMatch(/textbook LFU/);
    expect(COPY.assumption).toMatch(/since it was inserted/);
    expect(COPY.assumption).toMatch(/least recently used/);
    expect(COPY.assumption).toMatch(/Redis/);
  });

  test('every preset has a description', () => {
    for (const preset of PRESETS) expect(PRESET_TEXT[preset.id]).toMatch(/\w/);
  });

  test('each preset’s claim names the cache size it is true at, and holds at that size', () => {
    // The winner changes with the size (at size 3, Steady favourites gives FIFO 62.5% and LRU
    // 52.5%), so the text must say which size it describes.
    const rates = (id: string): Record<Policy, number> => {
      const preset = PRESETS.find((p) => p.id === id);
      if (!preset) throw new Error(`no preset ${id}`);
      return Object.fromEntries(
        POLICIES.map((policy) => [policy, simulate(policy, preset.capacity, preset.trace).hitRate]),
      ) as Record<Policy, number>;
    };
    for (const preset of PRESETS)
      expect(PRESET_TEXT[preset.id]).toMatch(
        new RegExp(`at cache size ${String(preset.capacity)}\\b`, 'i'),
      );

    const scan = rates('scan'); // “LFU keeps them”
    expect(scan.lfu).toBeGreaterThan(Math.max(scan.lru, scan.fifo));
    const shift = rates('shift'); // “LRU and FIFO follow the change … LFU keeps the old favourites”
    expect(Math.min(shift.lru, shift.fifo)).toBeGreaterThan(shift.lfu);
    const stable = Object.values(rates('stable')); // “within a few points of each other”
    expect(Math.max(...stable) - Math.min(...stable)).toBeLessThanOrEqual(0.05);
    const steady = PRESETS.find((p) => p.id === 'stable')?.trace ?? [];
    const atThree = POLICIES.map((policy) => simulate(policy, 3, steady).hitRate); // “Try size 3”
    expect(PRESET_TEXT.stable).toMatch(/size 3: they spread apart/);
    expect(Math.max(...atThree) - Math.min(...atThree)).toBeGreaterThan(0.05);
  });
});
