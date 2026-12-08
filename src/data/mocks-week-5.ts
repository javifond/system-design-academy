import type { Mock } from './schemas';

/** Week 5 mock interviews. Kept in its own file so parallel weeks don't edit the same lines. */
export const MOCKS_WEEK_5: Mock[] = [
  {
    id: 'url-shortener',
    kind: 'hld',
    title: 'A URL shortener at scale',
    prompt:
      'Design a public URL shortener. A signed-in user submits a long URL and gets back a short link such as `sho.rt/aZ3kQ9`; anyone who opens the short link is redirected to the long URL. Owners can see how many times each link was clicked, and can disable a link. Links never expire unless disabled.',
    scale:
      'Hypothetical scale for this exercise: 100 million new links a month, 10 billion redirects a month (100 reads per write), peaks of five times the average, and links kept for ten years. Target: redirects in under 50 ms at the 99th percentile for users on three continents, and redirects keep working when one region is lost.',
    bestAfterWeek: 5,
    phases: [
      {
        id: 'requirements',
        name: 'Requirements',
        minutes: 5,
        guidance:
          'Pin down the operations (create, redirect, disable, click counts), whether users may choose their own short code, how fresh click counts must be, and how quickly a disabled link must stop working. Say what you leave out, such as link previews or malware scanning.',
      },
      {
        id: 'estimation',
        name: 'Estimation',
        minutes: 5,
        guidance:
          'Writes and reads a second, average and peak; storage for ten years of links at a few hundred bytes each; how many characters a short code needs for that many links (62 characters per position, so 7 positions give about 3.5 trillion codes). Round hard and say each assumption aloud.',
      },
      {
        id: 'api-data-model',
        name: 'API and data model',
        minutes: 10,
        guidance:
          'A create endpoint that takes the long URL and an idempotency key and returns the short code; the redirect itself as a plain `GET` on the short path; a disable endpoint. A links table keyed by short code (long URL, owner, created, disabled flag) and a separate store for click events or counters.',
      },
      {
        id: 'high-level-design',
        name: 'High-level design',
        minutes: 10,
        guidance:
          'Separate the write path (create) from the read path (redirect). Show how a code is generated without collisions, where the links table lives and how it is partitioned, the cache and CDN in front of redirects, and how clicks are recorded without slowing the redirect.',
      },
      {
        id: 'deep-dive',
        name: 'Deep dive',
        minutes: 10,
        guidance:
          'Take the riskiest part and go deep: ID generation at many writers (ranges handed out per server, or a hash with a collision check), the redirect status and what it does to caching and click counts, the cache hit rate the read path needs, or what happens when a region or the cache tier is lost.',
      },
      {
        id: 'wrap-up',
        name: 'Wrap-up',
        minutes: 5,
        guidance:
          'Recap in a minute, name the biggest trade-off you made (usually caching redirects against accurate counts and instant disabling), and what you would monitor: redirect latency at the 99th percentile, cache hit rate, the share of unknown codes and the click pipeline’s backlog.',
      },
    ],
    rubric: [
      {
        id: 'requirements',
        criterion:
          'Clarified read and write volumes, custom codes, how fresh click counts must be and how fast disabling must take effect',
        points: 1,
      },
      {
        id: 'ids',
        criterion:
          'Generated short codes without collisions: a counter handed out in ranges per server and encoded in base 62, or a hash or random code with a uniqueness check on insert; and partitioned the links table by short code (Lessons 15–16)',
        points: 2,
      },
      {
        id: 'redirect-status',
        criterion:
          'Chose the redirect status deliberately: `301` is heuristically cacheable (cacheable without explicit headers), so browsers and the CDN may skip the service on repeat clicks (less load, undercounted clicks, slow to disable), while `302` reaches the service each time unless explicit cache headers say otherwise (Lesson 6)',
        points: 2,
      },
      {
        id: 'read-path',
        criterion:
          'Designed the read path: CDN and an in-memory cache in front of the links table, with reasoning about the hit rate (a small share of links takes most clicks), negative caching of unknown codes, and a TTL or delete-on-disable to bound staleness',
        points: 2,
      },
      {
        id: 'clicks',
        criterion:
          'Recorded clicks off the redirect path, as events counted asynchronously, and said how far behind counts may run',
        points: 1,
      },
      {
        id: 'availability',
        criterion:
          'Kept redirects working when a region or the cache tier is lost: replicas of the links table in other regions, failover for reads, and protecting the database from a cold cache (request coalescing, warming, load shedding)',
        points: 2,
      },
    ],
    followUps: [
      'A celebrity posts one of your links and it takes 30% of all redirects for an hour. What happens, and what do you change?',
      'Legal asks you to disable a link within one minute worldwide. Does your caching still work?',
      'The cache cluster in one region restarts empty at peak. Walk me through the next five minutes.',
      'Marketing wants each click’s country and referrer, in reports no more than a minute behind. What changes?',
    ],
  },
  {
    id: 'lru-cache',
    kind: 'lld',
    title: 'An LRU cache in TypeScript',
    prompt:
      'Design, and partly implement, an in-memory LRU cache class in TypeScript for a Node.js service: `get(key)` and `set(key, value)`, a maximum number of entries, and an optional time to live per entry. When the cache is full, setting a new key evicts the least recently used entry.',
    scale:
      'Hypothetical scale for this exercise: up to 100,000 entries in one process, tens of thousands of operations a second, so every operation must take constant time.',
    bestAfterWeek: 5,
    phases: [
      {
        id: 'clarify',
        name: 'Clarify',
        minutes: 5,
        guidance:
          'Does `get` count as a use? Does updating an existing key count as a use, and does it reset its time to live? What does `get` return for a missing or expired key? Is a capacity of 0 allowed? Single-threaded Node.js, or shared between workers?',
      },
      {
        id: 'public-api',
        name: 'Public API and types',
        minutes: 10,
        guidance:
          'Write the public types first: a generic class over key and value types, the constructor options (capacity, default time to live, an injectable clock) and the methods (`get`, `set`, `delete`, `size`). Keep it small and hard to misuse.',
      },
      {
        id: 'class-design',
        name: 'Class design',
        minutes: 10,
        guidance:
          'Choose the structure and justify it: a hash map from key to node plus a doubly linked list in recency order, or a JavaScript `Map`, which keeps insertion order, with delete-and-reinsert on every use. Say how expiry is stored and when it is checked.',
      },
      {
        id: 'core-logic',
        name: 'Core logic in code',
        minutes: 10,
        guidance:
          'Write `get` and `set` in TypeScript: move to the most recent end on a hit, insert at that end, evict from the least recent end when over capacity, and treat an expired entry as missing (and remove it) when you meet it.',
      },
      {
        id: 'tests',
        name: 'Tests and edge cases',
        minutes: 5,
        guidance:
          'List the tests: capacity 1, updating an existing key (no eviction, moves to most recent), `get` refreshing recency so a different key is evicted, expiry with a fake clock, deleting the only entry, and a long run that checks the size never exceeds capacity.',
      },
      {
        id: 'wrap-up',
        name: 'Wrap-up and extensions',
        minutes: 5,
        guidance:
          'Explain how you would add a memory limit in bytes, an LFU or scan-resistant variant, or sharing across processes, and what each would cost.',
      },
    ],
    rubric: [
      {
        id: 'clarify',
        criterion:
          'Clarified what counts as a use, what `get` returns for missing and expired keys, and whether updates reset the time to live',
        points: 1,
      },
      {
        id: 'structure',
        criterion:
          'O(1) `get` and `set`: a hash map plus a doubly linked list, or an ordered `Map` with delete-and-reinsert, naming the trade-off (the list is explicit and portable; the `Map` is shorter but relies on insertion order and does more work per hit)',
        points: 2,
      },
      {
        id: 'eviction',
        criterion:
          'Correct capacity and eviction: evicts exactly the least recently used entry, only when a new key would exceed capacity, never when an existing key is updated',
        points: 2,
      },
      {
        id: 'ttl',
        criterion:
          'TTL expiry with an injected clock: expired entries are treated as missing, and are removed lazily on access (or by an occasional sweep), with no timer per entry',
        points: 2,
      },
      {
        id: 'tests',
        criterion:
          'Named tests for capacity 1, updating an existing key, recency refreshed by `get`, expiry and size never exceeding capacity',
        points: 2,
      },
      {
        id: 'extensions',
        criterion:
          'Discussed one extension with its cost: a byte limit, scan resistance (segments or LFU), or why a shared cache such as Redis replaces this across processes',
        points: 1,
      },
    ],
    followUps: [
      'A nightly job reads every key once. What does that do to your cache, and how would you protect the popular entries?',
      'Values vary from 100 bytes to 5 MB. Is a limit on entry count still right?',
      'Ten Node.js processes each hold a copy. A value changes in the database. What do users see, and what do you do?',
      'How would you test the time-to-live logic without waiting in real time?',
    ],
  },
];
