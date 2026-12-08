// Visible text for the cache eviction playground, kept out of the view so a test can check acronyms.
import type { Policy, Preset } from './model';

export const POLICY_NAMES: Record<Policy, string> = {
  lru: 'LRU',
  lfu: 'LFU',
  fifo: 'FIFO',
};

export const PRESET_TEXT: Record<Preset['id'], string> = {
  scan: 'Three popular keys, interrupted twice by a one-off scan of keys nobody reads again. At cache size 4, LRU and FIFO let the scan push the popular keys out; LFU keeps them, because each scanned key has been read only once. Other sizes can change the result.',
  shift:
    'A and B are popular for a while, then C, D and E take over for good. At cache size 3, LRU and FIFO follow the change within a few requests; LFU keeps the old favourites for their high counts, so the new popular keys keep evicting each other. Other sizes can change the result.',
  stable:
    'A steady popular set, A to D, with occasional reads of rarer keys. At cache size 4, with popularity barely changing and nothing scanning, the three policies land within a few points of each other. Try size 3: they spread apart.',
};

export const COPY = {
  title: 'Three eviction policies, one request trace',
  intro:
    'The same requests go to three caches of the same size. Each uses a different rule for what to throw out when it is full. Pick a pattern and a size, compare the hit rates, then step through the trace to see each cache’s contents and what it evicted.',
  assumption:
    'Contents are listed next to evict first. LRU evicts the key whose last access is oldest. FIFO evicts the key inserted longest ago, and a hit does not change its place. This is textbook LFU: it evicts the key with the fewest accesses since it was inserted (the count starts again if the key comes back), and breaks a tie by evicting the least recently used. Redis’s LFU is different: an approximate counter that decays over time.',
  presetLegend: 'Request pattern',
  capacity: 'Cache size',
  step: 'Step',
  back: 'Back',
  reset: 'Reset',
} as const;
