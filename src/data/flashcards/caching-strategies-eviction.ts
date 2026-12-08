import type { Flashcard } from '../schemas';

const lesson = 'caching-strategies-eviction';

export default [
  {
    id: 'l20-cache-aside',
    lesson,
    front: 'Cache-aside: the read path and the write path?',
    back: 'Read: try the cache; on a miss read the database and fill the cache. Write: update the database, then delete the key. The cache holds what is actually read; the first read after a change is slow.',
    kind: 'concept',
  },
  {
    id: 'l20-delete-not-update',
    lesson,
    front: 'Why delete a cached key on write instead of updating it?',
    back: 'Deletes are idempotent; updates race. Two writers can update the database in one order and the cache in the other, leaving the older value cached. Facebook’s memcache deletes for this reason.',
    kind: 'trade-off',
  },
  {
    id: 'l20-write-through',
    lesson,
    front: 'Write-through: what you gain and what it costs?',
    back: 'The cache is updated on every write, so readers see fresh data. Costs: two writes each time, data nobody reads fills the cache, and a new node misses everything written before it joined.',
    kind: 'trade-off',
  },
  {
    id: 'l20-write-behind',
    lesson,
    front: 'Write-behind (write-back): the risk?',
    back: 'The cache acknowledges the write and updates the database later, so for a while the write exists only in the cache and is lost if the node fails. The lesson marks this ⚠ verify: no fetched primary source defines it.',
    kind: 'trade-off',
  },
  {
    id: 'l20-stale-set',
    lesson,
    front: 'What is a stale set, and how do leases stop it?',
    back: 'A slow reader writes an old value into the cache after a writer’s delete, and it stays until the TTL. With leases, a miss returns a token, a set must present it, and a delete invalidates it, so the late set is refused.',
    kind: 'concept',
  },
  {
    id: 'l20-stampede',
    lesson,
    front: 'Cache stampede (thundering herd): cause and four defences?',
    back: 'Many requests miss the same key at once and all query the database. Defences: coalesce misses (one request per key, or leases), jitter TTLs, refresh early or in the background, and cache negative answers.',
    kind: 'concept',
  },
  {
    id: 'l20-leases-numbers',
    lesson,
    front: 'What did leases do for Facebook’s database load?',
    back: 'One lease token per key every 10 s by default; others wait and retry. For keys prone to thundering herds, peak database queries fell from 17,000 a second to 1,300.',
    kind: 'number',
  },
  {
    id: 'l20-lru-lfu-fifo',
    lesson,
    front: 'LRU vs LFU vs FIFO in one line each?',
    back: 'LRU follows shifting popularity but a scan flushes it. LFU resists scans but clings to old favourites without decay. FIFO does no work on a hit and scales best, but usually misses more.',
    kind: 'trade-off',
  },
  {
    id: 'l20-redis-default',
    lesson,
    front: 'Redis eviction out of the box?',
    back: '`maxmemory-policy noeviction`: writes fail when memory is full. The docs suggest `allkeys-lru` as a good default. Its LRU samples 5 keys by default; its LFU uses small probabilistic counters that decay once a minute.',
    kind: 'number',
  },
  {
    id: 'l20-memcached-slru',
    lesson,
    front: 'How does memcached’s segmented LRU resist scans?',
    back: 'Items enter a hot segment; at its end they move to warm if read again, or to cold if not. Warm buffers scanning workloads such as crawlers, and eviction happens from cold (as described in 2018).',
    kind: 'concept',
  },
  {
    id: 'l20-fifo-research',
    lesson,
    front: 'Do `S3-FIFO` and `SIEVE` show that FIFO beats LRU?',
    back: 'No. They are FIFO-based designs (three queues; one queue and a pointer) that beat state-of-the-art algorithms on their authors’ traces. Plain FIFO is still described as less efficient than LRU.',
    kind: 'trade-off',
  },
  {
    id: 'l20-cold-cache',
    lesson,
    front: 'What did Slack’s 22 February 2022 incident show about caches?',
    back: 'A rolling restart replaced cache nodes with empty ones at peak; misses hit an expensive scatter query; the database overloaded and could not refill the cache. Throttling client boots let the cache fill again.',
    kind: 'concept',
  },
] satisfies Flashcard[];
