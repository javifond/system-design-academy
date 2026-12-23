import type { Quiz } from '../../../src/data/schemas';

export default {
  lesson: 'caching-strategies-eviction',
  q1: {
    prompt:
      'A product catalogue is read 200 times for every write. Prices change a few times a day and must show the new value within a minute; a few seconds of staleness is acceptable. The team uses a shared Redis cache in front of a relational database. Which caching approach fits best?',
    options: [
      {
        id: 'A',
        text: 'Cache-aside: read the cache, fill it on a miss; on a price change, update the database and then delete the key; give every key a TTL of a few minutes as a safety net.',
        correct: true,
        why: 'Reads dominate, so filling on demand keeps the cache small and full of what people read. Deleting on write is idempotent and avoids two writers leaving the older value; the TTL bounds the rare stale set that slips past the delete. The costs: a slow first read per key after each change, and a brief window of staleness, which the requirement allows.',
      },
      {
        id: 'B',
        text: 'Write-behind: write price changes to the cache only and let it update the database later in batches.',
        correct: false,
        why: 'It speeds up writes, which are not the problem here, and an acknowledged price change can exist only in the cache for a while, so a cache failure can lose it.',
      },
      {
        id: 'C',
        text: 'Cache-aside, but on a price change update the cached value instead of deleting it, so the next reader never misses.',
        correct: false,
        why: 'Updates race: two concurrent changes can reach the database in one order and the cache in the other, leaving the older price cached until its TTL. Deletes are idempotent, which is why Facebook’s memcache deletes rather than updates.',
      },
      {
        id: 'D',
        text: 'No TTL, so the cache never expires popular entries and the database is protected.',
        correct: false,
        why: 'Without a TTL, any stale set or missed delete stays wrong forever. Expiry, jittered to avoid stampedes, is the safety net that makes mistakes temporary.',
      },
    ],
  },
  q2: {
    prompt:
      'At 09:00 every weekday a news site’s database CPU jumps to 100% for about 90 seconds and page latency at the 99th percentile goes from 120 ms to 6 s. The front-page query is cached in Redis with a fixed TTL of 1 hour, refreshed by a job that runs at 08:00 each morning. A missing article ID returns “not found” from the database and is not cached. Last week a bot requested millions of random article IDs. What is going on, and what do you change?',
    modelAnswer: `**What is going on.**

1. **A synchronised expiry.** The 08:00 job writes the front page and other hot keys with the same 1-hour TTL, so they all expire together at 09:00, at a busy time. Every server misses at once and runs the same expensive queries in parallel: a stampede.
2. **Nothing coalesces the misses,** so each app server, and each request on it, goes to the database for the same key.
3. **Missing IDs are never cached,** so the bot’s random IDs each reached the database: the negative-caching gap.

**What to change.**

1. **Coalesce misses:** one request per key recomputes (a lock or lease per key, or single-flight in each server) while others wait briefly or get the stale value.
2. **Jitter TTLs** around the target (for example ±10%) so keys written together do not expire together, and refresh hot keys early (probabilistic early expiration, or a soft TTL with a background refresh that keeps serving the old value).
3. **Cache “not found”** with a short TTL of its own, and rate-limit or validate obviously bogus IDs at the edge.
4. **Check the database can survive a cold cache** at the busiest time, or keep serving stale values while it cannot.`,
    rubric: [
      {
        id: 'stampede',
        criterion:
          'Identifies a stampede caused by many hot keys expiring at the same moment, with nothing coalescing the misses',
        points: 2,
      },
      {
        id: 'negative',
        criterion:
          'Identifies the missing negative cache as the reason random IDs reached the database',
        points: 1,
      },
      {
        id: 'fixes',
        criterion:
          'Fixes with request coalescing or leases, jittered TTLs and early or background refresh',
        points: 2,
      },
    ],
  },
  q3: {
    prompt:
      'Design the cache for a social app’s profile service: 50,000 profile reads a second, 500 updates a second, one celebrity profile can take 5% of reads, a nightly analytics job reads every profile once, and the database can serve at most 10,000 reads a second. Choose the pattern, the eviction policy, and how you protect the database when the cache is cold.',
    modelAnswer: `**Pattern.** Cache-aside in a shared in-memory cache (Redis or Memcached): read the cache, fill on a miss, and on an update write the database and delete the key. Delete rather than update, because deletes are idempotent; add versions or leases if stale sets show up. Every key gets a TTL with jitter as a safety net.

**Hit rate the database needs.** The database takes at most 10,000 of 50,000 reads a second, so the cache must hit at least 80% at all times, and more with headroom. That makes the cache part of availability, not an optimisation.

**Eviction.** The nightly job reads every profile once, which would flush an LRU cache. Options: give the job its own path that does not fill the cache (read the database or a replica directly), or use an eviction policy that resists scans (LFU with decay, or a segmented LRU). With Redis, \`allkeys-lfu\` with its decaying counters fits.

**Hot key.** Five per cent of reads on one key is 2,500 a second on one cache node. Keep a small in-process cache with a short TTL in each app server for the hottest keys, or replicate the key under several names; coalesce misses for it.

**Cold cache.** Warm new nodes before they join, add capacity gradually (consistent hashing moves only a share of keys), shed or queue load when the hit rate drops, serve stale values while refilling, and coalesce misses so each key reaches the database once.

**Watch:** hit rate overall and per node, database reads a second against the 10,000 limit, evictions, and the hottest keys.`,
    rubric: [
      {
        id: 'pattern',
        criterion:
          'Chooses cache-aside with delete on update and jittered TTLs, and explains why delete rather than update',
        points: 1,
      },
      {
        id: 'hit-rate',
        criterion:
          'Works out that the database needs at least an 80% hit rate and treats the cache as part of availability',
        points: 1,
      },
      {
        id: 'scan',
        criterion:
          'Protects popular entries from the nightly scan (separate path, or a scan-resistant policy such as LFU with decay)',
        points: 1,
      },
      {
        id: 'hot-key',
        criterion: 'Handles the celebrity key with a local cache, replication or coalescing',
        points: 1,
      },
      {
        id: 'cold',
        criterion:
          'Plans for a cold cache: warming, gradual changes, load shedding and serving stale values',
        points: 1,
      },
    ],
  },
} satisfies Quiz;
